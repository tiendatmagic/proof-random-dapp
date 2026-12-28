import { BauCuaGame } from './components/BauCuaGame';
import { BingoGame } from './components/BingoGame';
import { CardDrawGame } from './components/CardDrawGame';
import { LuckyWheelGame } from './components/LuckyWheelGame';
import { MysteryBoxGame } from './components/MysteryBoxGame';
import { OanTuTiGame } from './components/OanTuTiGame';
import { PlinkoGame } from './components/PlinkoGame';
import { RacingGame } from './components/RacingGame';
import { ScratchCardGame } from './components/ScratchCardGame';
import { SeatingGame } from './components/SeatingGame';
import { SequenceGame } from './components/SequenceGame';
import { SlotMachineGame } from './components/SlotMachineGame';
import { StandardGame } from './components/StandardGame';
import { TarotGame } from './components/TarotGame';
import { VietlottGame } from './components/VietlottGame';
import { WhatToEatGame } from './components/WhatToEatGame';
import type { GameComponentProps } from './game.types';

export function GameShowcase(props: GameComponentProps) {
  const { skinType } = props;

  if (skinType === 'LuckyWheel') return <LuckyWheelGame {...props} />;
  if (skinType === 'Racing') return <RacingGame {...props} />;
  if (skinType === 'MysteryBox') return <MysteryBoxGame {...props} />;
  if (skinType === 'BauCua') return <BauCuaGame {...props} />;
  if (skinType === 'ScratchCard') return <ScratchCardGame {...props} />;
  if (skinType === 'Vietlott') return <VietlottGame {...props} />;
  if (skinType === 'Plinko') return <PlinkoGame {...props} />;
  if (skinType === 'SlotMachine') return <SlotMachineGame {...props} />;
  if (skinType === 'CardDraw') return <CardDrawGame {...props} />;
  if (skinType === 'OanTuTi') return <OanTuTiGame {...props} />;
  if (skinType === 'Sequence') return <SequenceGame {...props} />;
  if (skinType === 'WhatToEat') return <WhatToEatGame {...props} />;
  if (skinType === 'Tarot') return <TarotGame {...props} />;
  if (skinType === 'Bingo') return <BingoGame {...props} />;
  if (skinType.startsWith('Seating')) return <SeatingGame {...props} />;

  return <StandardGame {...props} />;
}
