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
      <TerminalCard title="Body & Big Brother × Lumen" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} variant="primary" onClick={() => onCommand('gym')}>
            GymMane
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('gym bodymap')}>
            Body Map
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('gym nutrition')}>
            Nutrition & water
          </TerminalButton>
          <TerminalButton palette={palette} variant="primary" onClick={() => onCommand('lumen')}>
            Big Brother × Lumen
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('big brother')}>
            Capture & Handoff
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('big brother scan')}>
            Scan QR
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('lumen search')}>
            Smart search
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('lumen vault')}>
            Hidden Vault
          </TerminalButton>
        </div>
      </TerminalCard>

      <TerminalCard title="Money & tools" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} onClick={() => onCommand('money')}>
            Money
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('split')}>
            Split bill
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('calc')}>
            Calculator
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('files')}>
            Files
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

      <TerminalCard title="Omarchy & Omaracle" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} variant="primary" onClick={() => onCommand('omaracle')}>
            Omaracle Voice Orb
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('inbox')}>
            Notification Inbox
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('wheel')}>
            Radial Thumb Wheel
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('widgets')}>
            .owl Widget Store
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('deck')}>
            Control Deck
          </TerminalButton>
          <TerminalButton palette={palette} onClick={onEditHome}>
            Edit Home
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('appearance')}>
            Omarchy Themes
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('settings')}>
            Settings
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('guide')}>
            Guide
          </TerminalButton>
        </div>
      </TerminalCard>
    </div>
  );
};
