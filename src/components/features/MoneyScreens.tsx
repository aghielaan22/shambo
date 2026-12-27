import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  Appearance,
  MoneyKind,
  MoneyLedger,
  SavedItem,
  TerminalPalette,
  Transaction,
} from '../../types';
import {
  amountInput,
  calcAppend,
  calcEvaluate,
  categoryKey,
  currentMonthKey,
  EXPENSE_CATEGORIES,
  formatMonthLabel,
  formatRm,
  parseReceiptDraft,
  parseSen,
  shiftMonth,
  splitBill,
  summarizeMonth,
  todayIsoDate,
} from '../../lib/money';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';

export const BillSplitScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
}> = ({ appearance, palette }) => {
  const [total, setTotal] = useState('');
  const [people, setPeople] = useState('2');
  const amount = parseSen(total);
  const count = /^\d+$/.test(people) ? Number(people) : NaN;
  const validCount = count >= 1 && count <= 100 ? count : null;

  return (
    <TerminalCard title="Split a bill" appearance={appearance} palette={palette}>
      <label className="flex flex-col gap-1.5 text-xs">
        <span style={{ color: palette.muted }}>Total including tax and service (RM)</span>
        <TerminalInput
          palette={palette}
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          placeholder="e.g. 100.00"
          inputMode="decimal"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-xs">
        <span style={{ color: palette.muted }}>People (1–100)</span>
        <TerminalInput
          palette={palette}
          value={people}
          onChange={(e) => setPeople(e.target.value.replace(/\D/g, '').slice(0, 3))}
          inputMode="numeric"
        />
      </label>

      {total.trim() && amount === null && (
        <div className="text-xs text-red-300">Enter a valid RM amount (e.g. 42.50).</div>
      )}
      {people.trim() && validCount === null && (
        <div className="text-xs text-red-300">Enter between 1 and 100 people.</div>
      )}

      {amount !== null && validCount !== null && (() => {
        const res = splitBill(amount, validCount);
        return (
          <div
            style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            className="flex flex-col gap-2 rounded-xl border p-4"
          >
            {res.extraSenPeople === 0 ? (
              <div className="flex items-center justify-between text-sm">
                <span style={{ color: palette.muted }}>Each person</span>
                <span className="font-bold tabular-nums" style={{ color: palette.primary }}>
                  {formatRm(res.regularShare)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: palette.muted }}>{res.extraSenPeople} pay</span>
                  <span className="font-bold tabular-nums" style={{ color: palette.primary }}>
                    {formatRm(res.regularShare + 1)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: palette.muted }}>{validCount - res.extraSenPeople} pay</span>
                  <span className="font-bold tabular-nums" style={{ color: palette.text }}>
                    {formatRm(res.regularShare)}
                  </span>
                </div>
              </>
            )}
          </div>
        );
      })()}
    </TerminalCard>
  );
};

export const CalculatorScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
}> = ({ appearance, palette }) => {
  const [expr, setExpr] = useState('');
  const [error, setError] = useState<string | null>(null);

  const press = (k: string) => {
    setError(null);
    if (k === 'C') {
      setExpr('');
      return;
    }
    if (k === '⌫') {
      setExpr((e) => e.slice(0, -1));
      return;
    }
    if (k === '=') {
      if (!expr) return;
      try {
        const result = calcEvaluate(expr);
        setExpr(String(result));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid expression');
      }
      return;
    }
    setExpr((e) => calcAppend(e, k));
  };

  const keys = [
    ['C', '⌫', '÷', '×'],
    ['7', '8', '9', '-'],
    ['4', '5', '6', '+'],
    ['1', '2', '3', '='],
    ['0', '.'],
  ];

  return (
    <TerminalCard title="Calculator" appearance={appearance} palette={palette}>
      <div
        style={{ borderColor: palette.line, backgroundColor: `${palette.background}B0` }}
        className="flex min-h-[76px] flex-col items-end justify-center rounded-xl border px-4 py-3"
      >
        <div
          className="w-full break-all text-right font-mono text-2xl font-bold tabular-nums"
          style={{ color: palette.primary }}
        >
          {expr || '0'}
        </div>
        {error && <div className="mt-1 text-xs text-red-300">{error}</div>}
      </div>

      <div className="flex flex-col gap-2">
        {keys.map((row, ri) => (
          <div key={ri} className={`grid gap-2 ${ri === 4 ? 'grid-cols-2' : 'grid-cols-4'}`}>
            {row.map((k) => {
              const isOp = '+-×÷'.includes(k);
              const isEq = k === '=';
              return (
                <TerminalButton
                  key={k}
                  palette={palette}
                  variant={isEq ? 'primary' : 'outline'}
                  className="min-h-[52px] text-base font-bold"
                  style={isOp && !isEq ? { color: palette.primary } : undefined}
                  onClick={() => press(k)}
                >
                  {k}
                </TerminalButton>
              );
            })}
          </div>
        ))}
      </div>
    </TerminalCard>
  );
};

export const ToolsScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  onCommand: (cmd: string) => void;
}> = ({ appearance, palette, onCommand }) => (
  <div className="grid gap-4 sm:grid-cols-3">
    <TerminalCard title="Money" appearance={appearance} palette={palette}>
      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Track income and expenses in RM, set monthly and category budgets, and link receipt photos.
      </p>
      <TerminalButton palette={palette} variant="primary" onClick={() => onCommand('money')}>
        Open Money
      </TerminalButton>
    </TerminalCard>
    <TerminalCard title="Split bill" appearance={appearance} palette={palette}>
      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Split any RM total evenly among 1–100 people down to the exact sen.
      </p>
      <TerminalButton palette={palette} onClick={() => onCommand('split')}>
        Open Splitter
      </TerminalButton>
    </TerminalCard>
    <TerminalCard title="Calculator" appearance={appearance} palette={palette}>
      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Clean arithmetic calculator with proper operator precedence.
      </p>
      <TerminalButton palette={palette} onClick={() => onCommand('calc')}>
        Open Calculator
      </TerminalButton>
    </TerminalCard>
  </div>
);

interface MoneyScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  ledger: MoneyLedger;
  receipt?: SavedItem | null;
  initialMonth?: string;
  onUpdateLedger: (next: MoneyLedger) => void;
  onOpenSplit: () => void;
  onBackFromReceipt?: () => void;
}

export const MoneyScreen: React.FC<MoneyScreenProps> = ({
  appearance,
  palette,
  ledger,
  receipt = null,
  initialMonth,
  onUpdateLedger,
  onOpenSplit,
  onBackFromReceipt,
}) => {
  const [monthKey, setMonthKey] = useState(initialMonth || currentMonthKey());
  const [editing, setEditing] = useState<Transaction | 'new' | null>(() => (receipt ? 'new' : null));
  const [budgetModal, setBudgetModal] = useState(false);
  const [catBudgetName, setCatBudgetName] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState('');

  const draftFromReceipt = useMemo(() => (receipt ? parseReceiptDraft(receipt.body) : null), [receipt]);

  const [formKind, setFormKind] = useState<MoneyKind>(MoneyKind.EXPENSE);
  const [formTitle, setFormTitle] = useState(receipt?.title || '');
  const [formAmount, setFormAmount] = useState(
    draftFromReceipt?.sen ? amountInput(draftFromReceipt.sen) : ''
  );
  const [formCategory, setFormCategory] = useState('Food');
  const [formDate, setFormDate] = useState(draftFromReceipt?.date || todayIsoDate());
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => summarizeMonth(ledger, monthKey), [ledger, monthKey]);

  const startNew = () => {
    setFormKind(MoneyKind.EXPENSE);
    setFormTitle('');
    setFormAmount('');
    setFormCategory('Food');
    setFormDate(todayIsoDate());
    setFormError(null);
    setEditing('new');
  };

  const startEdit = (tx: Transaction) => {
    setFormKind(tx.kind);
    setFormTitle(tx.title);
    setFormAmount(amountInput(tx.sen));
    setFormCategory(tx.category);
    setFormDate(tx.date);
    setFormError(null);
    setEditing(tx);
  };

  const saveTx = () => {
    const sen = parseSen(formAmount);
    if (sen === null) {
      setFormError('Enter a valid RM amount (e.g. 18.50).');
      return;
    }
    const title = formTitle.trim() || formCategory.trim() || 'Entry';
    const category = formCategory.trim() || 'General';
    const receiptId =
      editing && editing !== 'new' ? editing.receiptId : receipt?.id ?? '';

    if (receiptId && ledger.entries.some((e) => e.receiptId === receiptId && e.id !== (editing !== 'new' ? editing?.id : ''))) {
      setFormError('This receipt already has a logged expense.');
      return;
    }

    const tx: Transaction = {
      id: editing && editing !== 'new' ? editing.id : `tx-${Date.now()}`,
      kind: formKind,
      sen,
      title,
      category,
      date: formDate || todayIsoDate(),
      receiptId,
    };

    const nextEntries = [...ledger.entries.filter((e) => e.id !== tx.id), tx];
    onUpdateLedger({ ...ledger, entries: nextEntries });
    setMonthKey(tx.date.slice(0, 7));
    setEditing(null);
    if (receipt && onBackFromReceipt) onBackFromReceipt();
  };

  const deleteTx = (id: string) => {
    onUpdateLedger({ ...ledger, entries: ledger.entries.filter((e) => e.id !== id) });
    setEditing(null);
  };

  const saveMonthBudget = () => {
    const nextBudgets = { ...ledger.budgets };
    if (!budgetDraft.trim()) {
      delete nextBudgets[monthKey];
    } else {
      const sen = parseSen(budgetDraft);
      if (sen === null) return;
      nextBudgets[monthKey] = sen;
    }
    onUpdateLedger({ ...ledger, budgets: nextBudgets });
    setBudgetModal(false);
    setBudgetDraft('');
  };

  const saveCategoryBudget = () => {
    if (!catBudgetName) return;
    const current = (ledger.categoryBudgets[monthKey] ?? []).filter(
      (b) => categoryKey(b.name) !== categoryKey(catBudgetName)
    );
    if (budgetDraft.trim()) {
      const sen = parseSen(budgetDraft);
      if (sen === null) return;
      current.push({ name: catBudgetName, sen });
    }
    const nextMap = { ...ledger.categoryBudgets };
    if (current.length) nextMap[monthKey] = current;
    else delete nextMap[monthKey];
    onUpdateLedger({ ...ledger, categoryBudgets: nextMap });
    setCatBudgetName(null);
    setBudgetDraft('');
  };

  if (editing !== null) {
    return (
      <TerminalCard
        title={editing === 'new' ? (receipt ? 'Log receipt in Money' : 'New transaction') : 'Edit transaction'}
        appearance={appearance}
        palette={palette}
      >
        <div className="flex gap-2">
          {[MoneyKind.EXPENSE, MoneyKind.INCOME].map((k) => (
            <TerminalButton
              key={k}
              palette={palette}
              variant={formKind === k ? 'primary' : 'outline'}
              onClick={() => setFormKind(k)}
            >
              {k === MoneyKind.EXPENSE ? 'Expense' : 'Income'}
            </TerminalButton>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: palette.muted }}>Amount (RM)</span>
          <TerminalInput
            palette={palette}
            value={formAmount}
            onChange={(e) => setFormAmount(e.target.value)}
            placeholder="0.00"
            inputMode="decimal"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: palette.muted }}>Title</span>
          <TerminalInput
            palette={palette}
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="e.g. Lunch, Salary"
          />
        </label>
        <div className="flex flex-col gap-1.5 text-xs">
          <span style={{ color: palette.muted }}>Category</span>
          <div className="flex flex-wrap gap-1.5">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFormCategory(c)}
                style={{
                  borderColor: formCategory === c ? palette.primary : palette.line,
                  color: formCategory === c ? palette.primary : palette.text,
                  backgroundColor: formCategory === c ? `${palette.primary}1A` : 'transparent',
                }}
                className="cursor-pointer rounded-md border px-2.5 py-1 text-xs"
              >
                {c}
              </button>
            ))}
          </div>
          <TerminalInput
            palette={palette}
            value={formCategory}
            onChange={(e) => setFormCategory(e.target.value.slice(0, 40))}
            placeholder="Custom category"
          />
        </div>
        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: palette.muted }}>Date</span>
          <TerminalInput
            palette={palette}
            type="date"
            value={formDate}
            onChange={(e) => setFormDate(e.target.value)}
          />
        </label>
        {formError && <div className="text-xs text-red-300">{formError}</div>}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex gap-2">
            <TerminalButton palette={palette} variant="primary" onClick={saveTx}>
              Save
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                setEditing(null);
                if (receipt && onBackFromReceipt) onBackFromReceipt();
              }}
            >
              Cancel
            </TerminalButton>
          </div>
          {editing !== 'new' && (
            <TerminalButton palette={palette} variant="danger" onClick={() => deleteTx(editing.id)}>
              <Trash2 size={14} />
              Delete
            </TerminalButton>
          )}
        </div>
      </TerminalCard>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title="Monthly overview"
        appearance={appearance}
        palette={palette}
        action={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMonthKey(shiftMonth(monthKey, -1))}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="min-w-[78px] text-center text-xs font-semibold tabular-nums" style={{ color: palette.text }}>
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey(shiftMonth(monthKey, 1))}
              aria-label="Next month"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col">
            <span className="text-xs" style={{ color: palette.muted }}>Income</span>
            <span className="text-base font-bold tabular-nums" style={{ color: palette.text }}>
              {formatRm(summary.income)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs" style={{ color: palette.muted }}>Spent</span>
            <span className="text-base font-bold tabular-nums" style={{ color: palette.text }}>
              {formatRm(summary.expenses)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs" style={{ color: palette.muted }}>Net</span>
            <span className="text-base font-bold tabular-nums" style={{ color: palette.primary }}>
              {formatRm(summary.net)}
            </span>
          </div>
        </div>

        {summary.budget !== null && (
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (summary.expenses / Math.max(1, summary.budget)) * 100)}%`,
                  backgroundColor: summary.remaining !== null && summary.remaining < 0 ? '#f87171' : palette.primary,
                }}
              />
            </div>
            <div className="flex justify-between text-xs tabular-nums" style={{ color: palette.muted }}>
              <span>Budget {formatRm(summary.budget)}</span>
              <span>
                {summary.remaining !== null && summary.remaining < 0
                  ? `Over by ${formatRm(-summary.remaining)}`
                  : `Remaining ${formatRm(summary.remaining ?? 0)}`}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <TerminalButton palette={palette} variant="primary" onClick={startNew}>
            <Plus size={14} />
            Add transaction
          </TerminalButton>
          <TerminalButton
            palette={palette}
            onClick={() => {
              setBudgetDraft(summary.budget ? amountInput(summary.budget) : '');
              setBudgetModal(true);
            }}
          >
            {summary.budget === null ? 'Set budget' : 'Edit budget'}
          </TerminalButton>
          <TerminalButton palette={palette} variant="ghost" onClick={onOpenSplit}>
            Split bill
          </TerminalButton>
        </div>
      </TerminalCard>

      {budgetModal && (
        <TerminalCard title="Monthly budget (RM)" appearance={appearance} palette={palette}>
          <TerminalInput
            palette={palette}
            value={budgetDraft}
            onChange={(e) => setBudgetDraft(e.target.value)}
            placeholder="Leave empty to clear budget"
            inputMode="decimal"
          />
          <div className="flex gap-2">
            <TerminalButton palette={palette} variant="primary" onClick={saveMonthBudget}>
              Save budget
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => setBudgetModal(false)}>
              Cancel
            </TerminalButton>
          </div>
        </TerminalCard>
      )}

      {catBudgetName && (
        <TerminalCard title={`${catBudgetName} limit (RM)`} appearance={appearance} palette={palette}>
          <TerminalInput
            palette={palette}
            value={budgetDraft}
            onChange={(e) => setBudgetDraft(e.target.value)}
            placeholder="Leave empty to remove limit"
            inputMode="decimal"
          />
          <div className="flex gap-2">
            <TerminalButton palette={palette} variant="primary" onClick={saveCategoryBudget}>
              Save limit
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => setCatBudgetName(null)}>
              Cancel
            </TerminalButton>
          </div>
        </TerminalCard>
      )}

      {summary.categories.length > 0 && (
        <TerminalCard title="Categories" appearance={appearance} palette={palette}>
          <div className="flex flex-col gap-2.5">
            {summary.categories.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-medium" style={{ color: palette.text }}>
                    {cat.name}
                  </div>
                  <div className="tabular-nums" style={{ color: palette.muted }}>
                    {formatRm(cat.spent)}
                    {cat.limit !== null ? ` of ${formatRm(cat.limit)}` : ''}
                  </div>
                </div>
                <TerminalButton
                  palette={palette}
                  variant="ghost"
                  onClick={() => {
                    setBudgetDraft(cat.limit !== null ? amountInput(cat.limit) : '');
                    setCatBudgetName(cat.name);
                  }}
                >
                  {cat.limit === null ? 'Set limit' : 'Edit'}
                </TerminalButton>
              </div>
            ))}
          </div>
        </TerminalCard>
      )}

      <TerminalCard title="Transactions" appearance={appearance} palette={palette}>
        {summary.entries.length === 0 ? (
          <div className="py-4 text-sm" style={{ color: palette.muted }}>
            No transactions this month.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: palette.line }}>
            {summary.entries.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => startEdit(tx)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-90"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                    {tx.title}
                  </div>
                  <div className="text-xs" style={{ color: palette.muted }}>
                    {tx.category} · {tx.date}
                  </div>
                </div>
                <span
                  className="shrink-0 text-sm font-semibold tabular-nums"
                  style={{ color: tx.kind === MoneyKind.INCOME ? palette.primary : palette.text }}
                >
                  {tx.kind === MoneyKind.INCOME ? '+' : '−'}
                  {formatRm(tx.sen)}
                </span>
              </button>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
