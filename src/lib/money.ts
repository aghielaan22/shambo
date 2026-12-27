import { CategoryBudget, MoneyKind, MoneyLedger, Transaction } from '../types';

export const MAX_AMOUNT_SEN = 99_999_999_999;
export const MAX_CATEGORY_LENGTH = 40;
export const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills'];

export function categoryKey(name: string): string {
  return name.trim().toLowerCase();
}

const plainAmountRegex = /^(?:[0-9]{1,9}|[0-9]{1,3}(?:,[0-9]{3}){1,2})(?:\.[0-9]{1,2})?$/;

export function parseSen(input: string): number | null {
  const amount = input.trim();
  if (!plainAmountRegex.test(amount)) return null;
  const clean = amount.replace(/,/g, '');
  const [whole, frac = ''] = clean.split('.');
  const padded = (frac + '00').slice(0, 2);
  const sen = Number(whole) * 100 + Number(padded);
  if (!Number.isSafeInteger(sen) || sen < 1 || sen > MAX_AMOUNT_SEN) return null;
  return sen;
}

export function amountInput(sen: number): string {
  const sign = sen < 0 ? '-' : '';
  const abs = Math.abs(Math.round(sen));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function formatRm(sen: number): string {
  const sign = sen < 0 ? '−' : '';
  const abs = Math.abs(Math.round(sen)) / 100;
  return `${sign}RM ${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export interface BillSplit {
  regularShare: number;
  extraSenPeople: number;
}

export function splitBill(sen: number, people: number): BillSplit {
  if (sen <= 0 || people < 1 || people > 100) {
    throw new Error('Invalid bill split input');
  }
  return {
    regularShare: Math.floor(sen / people),
    extraSenPeople: sen % people,
  };
}

export interface CategorySpending {
  name: string;
  spent: number;
  limit: number | null;
  remaining: number | null;
}

export interface MoneyMonthSummary {
  entries: Transaction[];
  budget: number | null;
  income: number;
  expenses: number;
  net: number;
  remaining: number | null;
  categories: CategorySpending[];
}

export function summarizeMonth(ledger: MoneyLedger, monthKey: string): MoneyMonthSummary {
  const rows = ledger.entries
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => b.date.localeCompare(a.date));
  const expenses = rows.filter((e) => e.kind === MoneyKind.EXPENSE);
  const income = rows.filter((e) => e.kind === MoneyKind.INCOME).reduce((s, e) => s + e.sen, 0);
  const spentTotal = expenses.reduce((s, e) => s + e.sen, 0);

  const spendingMap = new Map<string, { name: string; spent: number }>();
  for (const e of expenses) {
    const k = categoryKey(e.category);
    const prev = spendingMap.get(k);
    if (prev) prev.spent += e.sen;
    else spendingMap.set(k, { name: e.category, spent: e.sen });
  }

  const limitMap = new Map<string, CategoryBudget>();
  for (const b of ledger.categoryBudgets[monthKey] ?? []) {
    limitMap.set(categoryKey(b.name), b);
  }

  const keys = new Set([...spendingMap.keys(), ...limitMap.keys()]);
  const categories: CategorySpending[] = Array.from(keys)
    .map((k) => {
      const sp = spendingMap.get(k);
      const lm = limitMap.get(k);
      const spent = sp?.spent ?? 0;
      const limit = lm?.sen ?? null;
      return {
        name: lm?.name ?? sp?.name ?? k,
        spent,
        limit,
        remaining: limit !== null ? limit - spent : null,
      };
    })
    .sort((a, b) => b.spent - a.spent || categoryKey(a.name).localeCompare(categoryKey(b.name)));

  const budget = ledger.budgets[monthKey] ?? null;
  return {
    entries: rows,
    budget,
    income,
    expenses: spentTotal,
    net: income - spentTotal,
    remaining: budget !== null ? budget - spentTotal : null,
    categories,
  };
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function todayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function currentMonthKey(): string {
  return todayIsoDate().slice(0, 7);
}

// Receipt draft parser ported from ReceiptDraft.kt
export interface ReceiptDraft {
  sen: number | null;
  date: string | null;
}

const totalLabelRegex =
  /^\s*(grand[ \t]+total|amount[ \t]+(?:due|paid)|total[ \t]+(?:due|paid)|jumlah[ \t]+(?:keseluruhan|bayaran)|total|jumlah)\b[ \t:=]*/i;
const amountOnlyRegex = /^(?:(RM|MYR)[ \t]*)?([0-9][0-9,.]*)(?:[ \t]*(RM|MYR))?$/i;
const foreignCurrencyRegex = /\b(?:SGD|USD|EUR|GBP|IDR|THB|JPY|AUD|CNY|HKD|KRW)\b|[$€£¥]/i;
const dateTokenRegex = /(?<!\d)(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})(?!\d)/g;

export function parseReceiptDraft(text: string): ReceiptDraft {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const totals: { priority: number; sen: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = totalLabelRegex.exec(line);
    if (!match) continue;
    const remainder = line.slice(match[0].length).trim() || (lines[i + 1] ?? '');
    const parsed = amountOnlyRegex.exec(remainder);
    if (!parsed) continue;
    const sen = parseSen(parsed[2]);
    if (sen === null) continue;
    const priority = /\s/.test(match[1]) ? 1 : 0;
    totals.push({ priority, sen });
  }

  let amount: number | null = null;
  if (!foreignCurrencyRegex.test(text) && totals.length > 0) {
    const highest = Math.max(...totals.map((t) => t.priority));
    const unique = Array.from(new Set(totals.filter((t) => t.priority === highest).map((t) => t.sen)));
    if (unique.length === 1) amount = unique[0];
  }

  const dates = new Set<string>();
  for (const m of text.matchAll(dateTokenRegex)) {
    const token = m[1];
    if (token.indexOf('-') === 4) {
      const [y, mo, d] = token.split('-').map(Number);
      const dt = new Date(y, mo - 1, d);
      if (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) {
        dates.add(token);
      }
    } else {
      const [d, mo, y] = token.split(/[/-]/).map(Number);
      const dt = new Date(y, mo - 1, d);
      if (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) {
        dates.add(`${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
      }
    }
  }

  return { sen: amount, date: dates.size === 1 ? Array.from(dates)[0] : null };
}

// Calculator engine ported from Calculator.kt
const CALC_OPERATORS = '+-×÷';
const calcTokensRegex = /[0-9]+(?:\.[0-9]*)?|[+\-×÷]/g;

export function calcAppend(expression: string, key: string): string {
  const last = expression.at(-1);
  if (key === '.') {
    let i = expression.length - 1;
    while (i >= 0 && !CALC_OPERATORS.includes(expression[i])) i--;
    const operand = expression.slice(i + 1);
    if (operand.includes('.')) return expression;
    return expression + (operand.length === 0 ? '0.' : '.');
  }
  if (CALC_OPERATORS.includes(key)) {
    if (!expression || expression === '-') return key === '-' ? '-' : expression;
    if (last && CALC_OPERATORS.includes(last)) return expression.slice(0, -1) + key;
    return expression + key;
  }
  return expression + key;
}

export function calcEvaluate(expression: string): number {
  const parts = expression.match(calcTokensRegex) ?? [];
  if (!parts.length || parts.join('') !== expression) throw new Error('Invalid expression');
  let idx = 0;
  const next = () => {
    if (idx >= parts.length) throw new Error('Incomplete expression');
    return parts[idx++];
  };
  const first = next();
  let term = first === '-' ? -Number(next()) : Number(first);
  let total = 0;
  let subtract = false;
  while (idx < parts.length) {
    const op = next();
    const operand = Number(next());
    if (op === '×') {
      term *= operand;
    } else if (op === '÷') {
      if (operand === 0) throw new Error('Cannot divide by zero');
      term /= operand;
    } else if (op === '+' || op === '-') {
      total = subtract ? total - term : total + term;
      term = operand;
      subtract = op === '-';
    } else {
      throw new Error('Unknown operator');
    }
  }
  const result = subtract ? total - term : total + term;
  if (!Number.isFinite(result)) throw new Error('Math error');
  return Math.round(result * 1e10) / 1e10;
}
