import React from 'react';
import { Appearance, TerminalPalette } from '../types';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface FeaturesPanelProps {
  appearance: Appearance;
  palette: TerminalPalette;
  onCommand: (cmd: string) => void;
  onSavedItems: () => void;
  onEditHome: () => void;
}

export const FeaturesPanel: React.FC<FeaturesPanelProps> = ({
  appearance,
  palette,
  onCommand,
  onSavedItems,
  onEditHome,
}) => {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <TerminalCard title="Capture and money" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} onClick={() => onCommand('big brother')}>
            Big Brother
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('split')}>
            Split bill
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('money')}>
            Money
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('calc')}>
            Calculator
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('big brother scan')}>
            Scan QR or barcode
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('big brother library')}>
            Capture library
          </TerminalButton>
        </div>
      </TerminalCard>

      <TerminalCard title="Workspaces and focus" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} onClick={() => onCommand('workspace')}>
            Workspaces
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('recipe')}>
            Recipes
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('brief')}>
            Briefing and focus
          </TerminalButton>
          <TerminalButton palette={palette} onClick={onSavedItems}>
            Saved items
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('pet')}>
            Unlock Pet
          </TerminalButton>
        </div>
      </TerminalCard>

      <TerminalCard title="Launcher" appearance={appearance} palette={palette} className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} onClick={() => onCommand('deck')}>
            Control Deck
          </TerminalButton>
          <TerminalButton palette={palette} onClick={onEditHome}>
            Edit Home and widgets
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('appearance')}>
            Customize appearance
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('settings')}>
            Launcher settings
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('guide')}>
            Guide
          </TerminalButton>
        </div>
      </TerminalCard>
    </div>
  );
};
