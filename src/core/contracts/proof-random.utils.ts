import { encodePacked, keccak256 } from 'thirdweb/utils';
import type {
  ClientDrawResult,
  DirectModResult,
  DrawSessionDetails,
  HashStep,
  TeamAssignment,
  VerificationStepsResult,
  VietlottType,
} from './proof-random.types';

type SupportedLang = 'vi' | 'en';

const SKIN_NAMES_BY_LANG: Record<SupportedLang, Record<string, string>> = {
  vi: {
    LuckyWheel: 'Vòng quay may mắn',
    Racing: 'Đua xe ngẫu nhiên',
    MysteryBox: 'Hộp quà bí ẩn',
    BauCua: 'Bầu Cua Tôm Cá',
    ScratchCard: 'Vé số cào',
    Vietlott: 'Xổ số Vietlott',
    Plinko: 'Thả bóng Plinko',
    SlotMachine: 'Quay Slot Machine',
    CardDraw: 'Bốc bài tây',
    OanTuTi: 'Oản tù tì',
    Sequence: 'Thứ tự ngẫu nhiên',
    WhatToEat: 'Hôm nay ăn gì?',
    Tarot: 'Rút bài Tarot',
    Bingo: 'Quay số Bingo',
    Dice: 'Quay xúc xắc',
    RandomLetter: 'Chữ cái ngẫu nhiên (A-Z)',
    CoinFlip: 'Lật đồng xu',
  },
  en: {
    LuckyWheel: 'Lucky Wheel',
    Racing: 'Random Racing',
    MysteryBox: 'Mystery Box',
    BauCua: 'Bau Cua Dice',
    ScratchCard: 'Scratch Card',
    Vietlott: 'Vietlott Lottery',
    Plinko: 'Plinko Drop',
    SlotMachine: 'Slot Machine',
    CardDraw: 'Playing Card Draw',
    OanTuTi: 'Rock Paper Scissors',
    Sequence: 'Random Sequence',
    WhatToEat: 'What to Eat?',
    Tarot: 'Tarot Reading',
    Bingo: 'Bingo Caller',
    Dice: 'Dice Roll',
    RandomLetter: 'Random Letter (A-Z)',
    CoinFlip: 'Coin Flip',
  },
};

const DRAW_TYPE_NAMES_BY_LANG: Record<SupportedLang, Record<number, string>> = {
  vi: {
    1: 'Quay số ngẫu nhiên',
    2: 'Chọn 1 tên ngẫu nhiên',
    3: 'Chọn nhiều người thắng',
    4: 'Lật đồng xu',
    5: 'Quay xúc xắc',
    6: 'Chẵn / Lẻ',
    7: 'Màu sắc ngẫu nhiên',
    8: 'Chữ cái ngẫu nhiên (A-Z)',
    9: 'Chia đội ngẫu nhiên',
  },
  en: {
    1: 'Random Number',
    2: 'Random Name',
    3: 'Multiple Winners',
    4: 'Coin Flip',
    5: 'Dice Roll',
    6: 'Even / Odd',
    7: 'Random Color',
    8: 'Random Letter (A-Z)',
    9: 'Random Team',
  },
};

function toBigIntValue(value: bigint | string | number): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') return BigInt(Math.trunc(value));
  return BigInt(value.trim());
}

export function solidityKeccak256Uint256(value: bigint | string | number): `0x${string}` {
  return keccak256(encodePacked(['uint256'], [toBigIntValue(value)]));
}

export function solidityKeccak256Uint256Pair(
  a: bigint | string | number,
  b: bigint | string | number,
): `0x${string}` {
  return keccak256(encodePacked(['uint256', 'uint256'], [toBigIntValue(a), toBigIntValue(b)]));
}

export function solidityKeccak256Uint256String(
  seed: bigint | string | number,
  tag: string,
): `0x${string}` {
  return keccak256(encodePacked(['uint256', 'string'], [toBigIntValue(seed), tag]));
}

export function parseEventNameAndSkin(rawEventName: string): { eventName: string; skin: string } {
  if (!rawEventName) return { eventName: '', skin: '' };
  const match = rawEventName.match(/^\[Skin:([^\]]+)\]\s*(.*)/);
  if (match) {
    return {
      skin: match[1],
      eventName: match[2],
    };
  }
  return {
    skin: '',
    eventName: rawEventName,
  };
}

export function splitEventNameAndDescription(eventName: string): {
  title: string;
  description: string;
} {
  if (!eventName) return { title: '', description: '' };
  const sepIndex = eventName.indexOf(' | ');
  if (sepIndex === -1) {
    return { title: eventName, description: '' };
  }
  return {
    title: eventName.slice(0, sepIndex),
    description: eventName.slice(sepIndex + 3),
  };
}

export function shortHash(val: string, prefix = 10, suffix = 6): string {
  if (!val || val.length <= prefix + suffix + 4) return val;
  return `${val.slice(0, prefix)}...${val.slice(-suffix)}`;
}

export function isNumberWinnersResult(drawType: number, skin?: string, result?: string): boolean {
  if (drawType !== 3) return false;
  if (skin && skin.startsWith('RandomNumber')) return true;
  if (result) {
    const clean = result.trim();
    if (clean && /^\d+(,\d+)*$/.test(clean)) return true;
  }
  return false;
}

export function getDrawTypeName(
  drawType: number,
  skin?: string,
  result?: string,
  lang: SupportedLang = 'vi',
): string {
  const isEn = lang === 'en';
  if (skin && skin.startsWith('RandomNumber')) {
    return isEn ? 'Random Number' : 'Quay số ngẫu nhiên';
  }
  if (isNumberWinnersResult(drawType, skin, result)) {
    return isEn ? 'Random Number' : 'Quay số ngẫu nhiên';
  }
  if (skin && skin.startsWith('Seating')) {
    return isEn ? 'Seating Chart' : 'Sơ đồ chỗ ngồi';
  }
  if (skin && SKIN_NAMES_BY_LANG[lang][skin]) return SKIN_NAMES_BY_LANG[lang][skin];
  return DRAW_TYPE_NAMES_BY_LANG[lang][drawType] ?? (isEn ? 'Unknown' : 'Chưa xác định');
}

export function getDrawTypeBadgeClass(drawType: number, skin?: string, result?: string): string {
  if (skin) {
    if (skin.startsWith('RandomNumber')) {
      return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200/40 dark:border-sky-800/40';
    }
    if (skin.startsWith('Seating')) {
      return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200/40 dark:border-teal-800/40';
    }
    switch (skin) {
      case 'CoinFlip':
      case 'Dice':
        return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200/40 dark:border-teal-800/40';
      case 'RandomLetter':
      case 'OanTuTi':
      case 'Sequence':
        return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200/40 dark:border-indigo-800/40';
      case 'Vietlott':
        return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-200/40 dark:border-red-800/40';
      case 'LuckyWheel':
        return 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-200/40 dark:border-pink-800/40';
      case 'MysteryBox':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200/40 dark:border-amber-800/40';
      case 'BauCua':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/40 dark:border-emerald-800/40';
      case 'Racing':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/40 dark:border-blue-800/40';
      case 'ScratchCard':
        return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/40 dark:border-purple-800/40';
      case 'Plinko':
        return 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-200/40 dark:border-cyan-800/40';
      case 'SlotMachine':
        return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200/40 dark:border-orange-800/40';
      case 'CardDraw':
        return 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-200/40 dark:border-fuchsia-800/40';
      case 'WhatToEat':
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200/40 dark:border-rose-800/40';
      default:
        return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/40 dark:border-purple-800/40';
    }
  }

  if (isNumberWinnersResult(drawType, skin, result)) {
    return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200/40 dark:border-sky-800/40';
  }

  switch (drawType) {
    case 1:
    case 2:
    case 3:
      return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200/40 dark:border-sky-800/40';
    case 4:
    case 5:
    case 6:
      return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200/40 dark:border-teal-800/40';
    case 7:
    case 8:
    case 9:
      return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200/40 dark:border-indigo-800/40';
    default:
      return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-200/40 dark:border-slate-800/40';
  }
}

export function calculateResultClientSide(
  drawType: number,
  param1: number,
  param2: number,
  randomWord: string,
  participants: string[],
  lang: SupportedLang = 'vi',
): ClientDrawResult | null {
  if (!randomWord || randomWord === '0') return null;

  const seed = BigInt(randomWord);

  if (drawType === 1) {
    const min = BigInt(param1);
    const max = BigInt(param2);
    const resultVal = min + (seed % (max - min + 1n));
    return {
      result: resultVal.toString(),
      winners: [resultVal.toString()],
    };
  }

  if (drawType === 2) {
    if (param1 <= 0) return null;
    const idx = Number(seed % BigInt(param1));
    const winnerName = participants[idx] ? participants[idx] : `Index: ${idx}`;
    return {
      result: idx.toString(),
      winners: [winnerName],
    };
  }

  if (drawType === 3) {
    const total = param1;
    const k = param2;
    if (total <= 0 || k <= 0) return { result: '', winners: [] };

    const winners: string[] = [];
    const winnerIndices: number[] = [];
    let tempRandom = seed;

    for (let i = 0; i < k; i++) {
      const hashHex = solidityKeccak256Uint256Pair(tempRandom, BigInt(i));
      tempRandom = BigInt(hashHex);
      let candidate = Number(tempRandom % BigInt(total));

      let duplicate = winnerIndices.includes(candidate);
      if (duplicate) {
        let attempt = 0;
        while (duplicate && attempt < 30) {
          const retryHash = solidityKeccak256Uint256Pair(tempRandom, BigInt(attempt + 100));
          tempRandom = BigInt(retryHash);
          candidate = Number(tempRandom % BigInt(total));
          duplicate = winnerIndices.includes(candidate);
          attempt++;
        }
      }

      winnerIndices.push(candidate);
      const name = participants[candidate] ? participants[candidate] : `Index: ${candidate}`;
      winners.push(name);
    }

    return {
      result: winnerIndices.join(','),
      winners,
    };
  }

  if (drawType === 4) {
    const res = seed % 2n === 0n ? 'Heads' : 'Tails';
    return { result: res, winners: [res] };
  }

  if (drawType === 5) {
    if (param1 <= 0) return null;
    const resVal = 1n + (seed % BigInt(param1));
    return {
      result: resVal.toString(),
      winners: [lang === 'en' ? `Side ${resVal.toString()}` : `Mặt ${resVal.toString()}`],
    };
  }

  if (drawType === 6) {
    const res = seed % 2n === 0n ? 'Even' : 'Odd';
    return { result: res, winners: [res] };
  }

  if (drawType === 7) {
    const hashHex = solidityKeccak256Uint256(seed);
    const byte31 = hashHex.slice(-2);
    const byte30 = hashHex.slice(-4, -2);
    const byte29 = hashHex.slice(-6, -4);
    const color = `#${byte31}${byte30}${byte29}`.toUpperCase();
    return { result: color, winners: [color] };
  }

  if (drawType === 8) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const idx = Number(seed % 26n);
    const letter = letters[idx];
    return { result: letter, winners: [letter] };
  }

  if (drawType === 9) {
    const total = param1;
    const numTeams = param2;
    if (total <= 0 || numTeams <= 0) return { result: 'Teams Assigned', teams: [] };

    const teams: TeamAssignment[] = [];
    for (let t = 0; t < numTeams; t++) {
      teams.push({ name: `Team ${String.fromCharCode(65 + t)}`, members: [] });
    }

    const indices = Array.from({ length: total }, (_, i) => i);
    let tempRandom = seed;

    for (let i = total - 1; i > 0; i--) {
      const hashHex = solidityKeccak256Uint256Pair(tempRandom, BigInt(i));
      tempRandom = BigInt(hashHex);
      const swapIdx = Number(tempRandom % BigInt(i + 1));

      const temp = indices[i];
      indices[i] = indices[swapIdx];
      indices[swapIdx] = temp;
    }

    for (let i = 0; i < total; i++) {
      const memberIdx = indices[i];
      const memberName = participants[memberIdx]
        ? participants[memberIdx]
        : `Index: ${memberIdx}`;
      const teamIdx = i % numTeams;
      teams[teamIdx].members.push(memberName);
    }

    return {
      result: 'Teams Assigned',
      teams,
    };
  }

  return null;
}

function buildVietlottHashChainSteps(
  randomWord: string,
  type: VietlottType,
  lang: SupportedLang = 'vi',
): HashStep[] {
  const isEn = lang === 'en';
  const steps: HashStep[] = [];
  let currentSeed = randomWord;

  if (type === 'Mega645') {
    const pool = Array.from({ length: 45 }, (_, i) => i + 1);
    for (let i = 0; i < 6; i++) {
      const poolSize = pool.length;
      const hash = solidityKeccak256Uint256String(currentSeed, `Mega645_${i}`);
      const randIdx = Number(BigInt(hash) % BigInt(poolSize));
      const num = pool.splice(randIdx, 1)[0];
      steps.push({
        stepIndex: i + 1,
        label: isEn
          ? `Ball #${i + 1} — Hash with tag "Mega645_${i}"`
          : `Số thứ ${i + 1} — Băm với tag "Mega645_${i}"`,
        inputSeed: shortHash(currentSeed),
        inputSeedFull: currentSeed,
        hashOutput: shortHash(hash),
        hashOutputFull: hash,
        poolSizeBefore: poolSize,
        indexChosen: randIdx,
        valueChosen: isEn
          ? `keccak256(seed, "Mega645_${i}") % ${poolSize} = index ${randIdx} → Ball ${num}`
          : `keccak256(seed, "Mega645_${i}") % ${poolSize} = index ${randIdx} → Số ${num}`,
      });
      currentSeed = hash;
    }
    return steps;
  }

  if (type === 'Power655') {
    const pool = Array.from({ length: 55 }, (_, i) => i + 1);
    for (let i = 0; i < 6; i++) {
      const poolSize = pool.length;
      const hash = solidityKeccak256Uint256String(currentSeed, `Power655_${i}`);
      const randIdx = Number(BigInt(hash) % BigInt(poolSize));
      const num = pool.splice(randIdx, 1)[0];
      steps.push({
        stepIndex: i + 1,
        label: isEn
          ? `Ball #${i + 1} — Hash with tag "Power655_${i}"`
          : `Số thứ ${i + 1} — Băm với tag "Power655_${i}"`,
        inputSeed: shortHash(currentSeed),
        inputSeedFull: currentSeed,
        hashOutput: shortHash(hash),
        hashOutputFull: hash,
        poolSizeBefore: poolSize,
        indexChosen: randIdx,
        valueChosen: isEn
          ? `keccak256(seed, "Power655_${i}") % ${poolSize} = index ${randIdx} → Ball ${num}`
          : `keccak256(seed, "Power655_${i}") % ${poolSize} = index ${randIdx} → Số ${num}`,
      });
      currentSeed = hash;
    }
    const bonusPoolSize = pool.length;
    const bonusHash = solidityKeccak256Uint256String(currentSeed, 'Power655_Bonus');
    const bonusIdx = Number(BigInt(bonusHash) % BigInt(bonusPoolSize));
    const bonus = pool[bonusIdx];
    steps.push({
      stepIndex: 7,
      label: isEn
        ? 'Bonus Ball — Hash with tag "Power655_Bonus"'
        : 'Số Đặc Biệt (Bonus) — Băm với tag "Power655_Bonus"',
      inputSeed: shortHash(currentSeed),
      inputSeedFull: currentSeed,
      hashOutput: shortHash(bonusHash),
      hashOutputFull: bonusHash,
      poolSizeBefore: bonusPoolSize,
      indexChosen: bonusIdx,
      valueChosen: isEn
        ? `keccak256(seed, "Power655_Bonus") % ${bonusPoolSize} = index ${bonusIdx} → Ball ${bonus}`
        : `keccak256(seed, "Power655_Bonus") % ${bonusPoolSize} = index ${bonusIdx} → Số ${bonus}`,
    });
    return steps;
  }

  const pool = Array.from({ length: 80 }, (_, i) => i + 1);
  for (let i = 0; i < 20; i++) {
    const poolSize = pool.length;
    const hash = solidityKeccak256Uint256String(currentSeed, `Keno_${i}`);
    const randIdx = Number(BigInt(hash) % BigInt(poolSize));
    const num = pool.splice(randIdx, 1)[0];
    steps.push({
      stepIndex: i + 1,
      label: isEn
        ? `Ball #${i + 1} — Hash with tag "Keno_${i}"`
        : `Số thứ ${i + 1} — Băm với tag "Keno_${i}"`,
      inputSeed: shortHash(currentSeed),
      inputSeedFull: currentSeed,
      hashOutput: shortHash(hash),
      hashOutputFull: hash,
      poolSizeBefore: poolSize,
      indexChosen: randIdx,
      valueChosen: isEn
        ? `keccak256(seed, "Keno_${i}") % ${poolSize} = index ${randIdx} → Ball ${num}`
        : `keccak256(seed, "Keno_${i}") % ${poolSize} = index ${randIdx} → Số ${num}`,
    });
    currentSeed = hash;
  }
  return steps;
}

export function buildVerificationSteps(
  details: DrawSessionDetails | null | undefined,
  options?: {
    vietlottType?: VietlottType;
    includeVietlottHashChain?: boolean;
    lang?: SupportedLang;
  },
): VerificationStepsResult {
  const lang: SupportedLang = options?.lang ?? 'vi';
  const isEn = lang === 'en';
  const empty: VerificationStepsResult = {
    isHashChain: false,
    hashSteps: [],
    directModResult: null,
  };

  if (!details || !details.randomWord || details.randomWord === '0') {
    return empty;
  }

  const { drawType, param1, param2, randomWord, participants, skin } = details;
  const seed = BigInt(randomWord);

  if (skin === 'BauCua') {
    const bauCuaNames = isEn
      ? ['Gourd', 'Crab', 'Shrimp', 'Fish', 'Rooster', 'Deer']
      : ['Bầu', 'Cua', 'Tôm', 'Cá', 'Gà', 'Nai'];
    const d1 = Number(seed % 6n);
    const hash2 = solidityKeccak256Uint256Pair(seed, 1n);
    const d2 = Number(BigInt(hash2) % 6n);
    const hash3 = solidityKeccak256Uint256Pair(seed, 2n);
    const d3 = Number(BigInt(hash3) % 6n);

    return {
      isHashChain: true,
      directModResult: null,
      hashSteps: [
        {
          stepIndex: 1,
          label: isEn
            ? 'Die 1 — Computed directly from randomWord'
            : 'Xúc xắc 1 — Tính trực tiếp từ randomWord',
          inputSeed: shortHash(randomWord),
          inputSeedFull: randomWord,
          hashOutput: isEn ? 'direct mod' : 'mod trực tiếp',
          hashOutputFull: randomWord,
          poolSizeBefore: 6,
          indexChosen: d1,
          valueChosen: `${randomWord} % 6 = ${d1} → ${bauCuaNames[d1]}`,
        },
        {
          stepIndex: 2,
          label: isEn ? 'Die 2 — Hashed with nonce "1"' : 'Xúc xắc 2 — Băm với nonce "1"',
          inputSeed: shortHash(randomWord),
          inputSeedFull: randomWord,
          hashOutput: shortHash(hash2),
          hashOutputFull: hash2,
          poolSizeBefore: 6,
          indexChosen: d2,
          valueChosen: `keccak256(seed, "1") % 6 = ${d2} → ${bauCuaNames[d2]}`,
        },
        {
          stepIndex: 3,
          label: isEn ? 'Die 3 — Hashed with nonce "2"' : 'Xúc xắc 3 — Băm với nonce "2"',
          inputSeed: shortHash(randomWord),
          inputSeedFull: randomWord,
          hashOutput: shortHash(hash3),
          hashOutputFull: hash3,
          poolSizeBefore: 6,
          indexChosen: d3,
          valueChosen: `keccak256(seed, "2") % 6 = ${d3} → ${bauCuaNames[d3]}`,
        },
      ],
    };
  }

  if (drawType === 1) {
    if (skin === 'Vietlott') {
      if (options?.includeVietlottHashChain) {
        return {
          isHashChain: true,
          hashSteps: buildVietlottHashChainSteps(
            randomWord,
            options.vietlottType ?? 'Mega645',
            lang,
          ),
          directModResult: null,
        };
      }
      const mod = Number(seed % 80n);
      return {
        isHashChain: false,
        hashSteps: [],
        directModResult: {
          label: isEn
            ? 'Vietlott Lottery — Checksum number (On-Chain)'
            : 'Xổ số Vietlott — Tính số kiểm tra (On-Chain)',
          formula: 'randomWord % 80 + 1',
          modulo: `${randomWord} % 80 = ${mod}`,
          result: isEn ? `Checksum number: ${mod + 1}` : `Số kiểm tra: ${mod + 1}`,
        },
      };
    }

    if (skin === 'OanTuTi') {
      const hands = isEn ? ['Scissors', 'Rock', 'Paper'] : ['Kéo', 'Búa', 'Bao'];
      const playerMod = Number(seed % 3n);
      const cpuMod = Number((seed / 3n) % 3n);
      const playerHand = hands[playerMod];
      const cpuHandVal = hands[cpuMod];

      let resultText: string;
      if (playerMod === cpuMod) {
        resultText = isEn
          ? `Player (${playerHand}) DREW CPU (${cpuHandVal})`
          : `Người chơi (${playerHand}) HÒA Máy (${cpuHandVal})`;
      } else if (
        (playerMod === 0 && cpuMod === 2) ||
        (playerMod === 1 && cpuMod === 0) ||
        (playerMod === 2 && cpuMod === 1)
      ) {
        resultText = isEn
          ? `Player (${playerHand}) BEAT CPU (${cpuHandVal})`
          : `Người chơi (${playerHand}) CHIẾN THẮNG Máy (${cpuHandVal})`;
      } else {
        resultText = isEn
          ? `CPU (${cpuHandVal}) BEAT Player (${playerHand})`
          : `Máy (${cpuHandVal}) CHIẾN THẮNG Người chơi (${playerHand})`;
      }

      return {
        isHashChain: false,
        hashSteps: [],
        directModResult: {
          label: isEn
            ? 'Rock Paper Scissors — Computed directly from randomWord'
            : 'Oản tù tì (OanTuTi) — Tính trực tiếp từ randomWord',
          formula: 'Player = randomWord % 3; CPU = (randomWord / 3) % 3',
          modulo: `Player = ${randomWord} % 3 = ${playerMod} (${playerHand}); CPU = (${randomWord} / 3) % 3 = ${cpuMod} (${cpuHandVal})`,
          result: resultText,
        },
      };
    }

    const min = BigInt(param1);
    const max = BigInt(param2);
    const range = max - min + 1n;
    const mod = seed % range;
    const result = (min + mod).toString();

    return {
      isHashChain: false,
      hashSteps: [],
      directModResult: {
        label: isEn
          ? 'Random Number — Computed directly from randomWord'
          : 'Random Number — Tính trực tiếp từ randomWord',
        formula: 'randomWord % (max − min + 1) + min',
        modulo: `${randomWord} % ${range.toString()} = ${mod.toString()}`,
        result: isEn
          ? `Offset: ${mod.toString()} → Result: ${result}`
          : `Vị trí: ${mod.toString()} → Kết quả: ${result}`,
      },
    };
  }

  if (drawType === 2) {
    if (param1 <= 0) return empty;
    const total = BigInt(param1);
    const idx = seed % total;
    const name = participants[Number(idx)] ? participants[Number(idx)] : `Index: ${idx.toString()}`;

    const skinsWithStep: Record<string, string> = isEn
      ? {
          Plinko: 'Plinko Drop',
          SlotMachine: 'Slot Machine',
          CardDraw: 'Playing Card Draw',
          LuckyWheel: 'Lucky Wheel',
          Racing: 'Random Racing',
          MysteryBox: 'Mystery Box',
          WhatToEat: 'What to Eat?',
        }
      : {
          Plinko: 'Thả bóng Plinko',
          SlotMachine: 'Slot Machine',
          CardDraw: 'Bốc bài tây',
          LuckyWheel: 'Vòng quay may mắn',
          Racing: 'Đua xe ngẫu nhiên',
          MysteryBox: 'Hộp quà bí ẩn',
          WhatToEat: 'Hôm nay ăn gì?',
        };
    const prefix = skin && skinsWithStep[skin] ? `${skinsWithStep[skin]} — ` : 'Random Name — ';

    return {
      isHashChain: false,
      hashSteps: [],
      directModResult: {
        label: isEn
          ? `${prefix}Computed directly from randomWord`
          : `${prefix}Tính trực tiếp từ randomWord`,
        formula: isEn
          ? 'randomWord % total participants'
          : 'randomWord % tổng số người tham gia',
        modulo: `${randomWord} % ${param1} = ${idx.toString()}`,
        result: isEn
          ? `Index: ${idx.toString()} → Winner: "${name}"`
          : `Vị trí: ${idx.toString()} → Người thắng: "${name}"`,
      },
    };
  }

  if (drawType === 4) {
    const mod = seed % 2n;
    return {
      isHashChain: false,
      hashSteps: [],
      directModResult: {
        label: isEn
          ? 'Coin Flip — Computed directly from randomWord'
          : 'Coin Flip — Tính trực tiếp từ randomWord',
        formula: 'randomWord % 2',
        modulo: `${randomWord} % 2 = ${mod.toString()}`,
        result: isEn
          ? `Result: ${mod === 0n ? '0 → Heads' : '1 → Tails'}`
          : `Kết quả: ${mod === 0n ? '0 → Heads (Mặt ngửa)' : '1 → Tails (Mặt sấp)'}`,
      },
    };
  }

  if (drawType === 5) {
    if (param1 <= 0) return empty;
    const sides = BigInt(param1);
    const mod = seed % sides;
    const result = (1n + mod).toString();
    return {
      isHashChain: false,
      hashSteps: [],
      directModResult: {
        label: isEn
          ? `Dice Roll (${param1} sides) — Computed directly from randomWord`
          : `Dice Roll (${param1} mặt) — Tính trực tiếp từ randomWord`,
        formula: isEn ? '1 + (randomWord % sides)' : '1 + (randomWord % số mặt xúc xắc)',
        modulo: `1 + (${randomWord} % ${param1}) = 1 + ${mod.toString()} = ${result}`,
        result: isEn ? `Result: Side ${result}` : `Kết quả: Mặt số ${result}`,
      },
    };
  }

  if (drawType === 6) {
    const mod = seed % 2n;
    const directModResult: DirectModResult = {
      label: isEn
        ? 'Even/Odd — Computed directly from randomWord'
        : 'Even/Odd — Tính trực tiếp từ randomWord',
      formula: 'randomWord % 2',
      modulo: `${randomWord} % 2 = ${mod.toString()}`,
      result: isEn
        ? `Result: ${mod === 0n ? '0 → Even' : '1 → Odd'}`
        : `Kết quả: ${mod === 0n ? '0 → Even (Chẵn)' : '1 → Odd (Lẻ)'}`,
    };
    return { isHashChain: false, hashSteps: [], directModResult };
  }

  if (drawType === 8) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const mod = seed % 26n;
    const letter = letters[Number(mod)];
    return {
      isHashChain: false,
      hashSteps: [],
      directModResult: {
        label: isEn
          ? 'Random Letter — Computed directly from randomWord'
          : 'Random Letter — Tính trực tiếp từ randomWord',
        formula: isEn ? 'randomWord % 26 → letter A-Z' : 'randomWord % 26 → chữ cái A-Z',
        modulo: `${randomWord} % 26 = ${mod.toString()}`,
        result: isEn
          ? `Index: ${mod.toString()} → Letter: "${letter}"`
          : `Vị trí: ${mod.toString()} → Chữ cái: "${letter}"`,
      },
    };
  }

  if (drawType === 7) {
    const hashHex = solidityKeccak256Uint256(seed);
    const byte31 = hashHex.slice(-2);
    const byte30 = hashHex.slice(-4, -2);
    const byte29 = hashHex.slice(-6, -4);
    const color = `#${byte31}${byte30}${byte29}`.toUpperCase();
    return {
      isHashChain: true,
      directModResult: null,
      hashSteps: [
        {
          stepIndex: 1,
          label: isEn
            ? 'Step 1 — Hash randomWord → HEX Color'
            : 'Bước 1 — Băm randomWord → Mã màu HEX',
          inputSeed: shortHash(randomWord),
          inputSeedFull: randomWord,
          hashOutput: shortHash(hashHex),
          hashOutputFull: hashHex,
          poolSizeBefore: 0,
          indexChosen: 0,
          valueChosen: isEn
            ? `Last 3 bytes reversed (hash[31], hash[30], hash[29]): "${(byte31 + byte30 + byte29).toUpperCase()}" → Color: ${color}`
            : `3 byte cuối đảo ngược (hash[31], hash[30], hash[29]): "${(byte31 + byte30 + byte29).toUpperCase()}" → Màu: ${color}`,
        },
      ],
    };
  }

  if (drawType === 3) {
    const k = param2;
    const total = param1;
    if (total <= 0 || k <= 0) {
      return { isHashChain: true, hashSteps: [], directModResult: null };
    }

    const steps: HashStep[] = [];
    let tempRandom = seed;
    const winnerIndices: number[] = [];

    let labelPrefix = isEn ? 'Pick winner' : 'Chọn người thắng thứ';
    if (skin === 'Sequence') {
      labelPrefix = isEn ? 'Assign position' : 'Xếp vị trí thứ';
    } else if (skin && skin.startsWith('Seating')) {
      labelPrefix = isEn ? 'Assign seat' : 'Xếp vào vị trí ghế thứ';
    } else if (skin === 'WhatToEat') {
      labelPrefix = isEn ? 'Pick dish' : 'Chọn món ăn thứ';
    } else if (skin === 'Bingo') {
      labelPrefix = isEn ? 'Draw Bingo ball' : 'Chọn bóng Bingo thứ';
    } else if (skin === 'RandomLetter') {
      labelPrefix = isEn ? 'Pick letter' : 'Chọn chữ cái thứ';
    } else if (skin === 'Dice') {
      labelPrefix = isEn ? 'Roll die' : 'Tung xúc xắc thứ';
    } else if (skin === 'CoinFlip') {
      labelPrefix = isEn ? 'Flip coin' : 'Lật đồng xu thứ';
    }

    for (let i = 0; i < k; i++) {
      const inputSeed = tempRandom.toString();
      const hashHex = solidityKeccak256Uint256Pair(tempRandom, BigInt(i));
      tempRandom = BigInt(hashHex);
      let candidate = Number(tempRandom % BigInt(total));

      let duplicate = winnerIndices.includes(candidate);
      if (duplicate) {
        let attempt = 0;
        while (duplicate && attempt < 30) {
          const retryHash = solidityKeccak256Uint256Pair(tempRandom, BigInt(attempt + 100));
          tempRandom = BigInt(retryHash);
          candidate = Number(tempRandom % BigInt(total));
          duplicate = winnerIndices.includes(candidate);
          attempt++;
        }
      }
      winnerIndices.push(candidate);

      const rawName = participants[candidate] ? participants[candidate] : `Index ${candidate}`;
      const name = rawName.replace(/_\d+$/, '');

      let valueChosenText = isEn
        ? `Index ${candidate} → "${name}"`
        : `Vị trí index ${candidate} → "${name}"`;
      if (skin === 'Sequence') {
        valueChosenText = isEn ? `Queue #${i + 1} → "${name}"` : `Hàng đợi #${i + 1} → "${name}"`;
      } else if (skin && skin.startsWith('Seating')) {
        const cols = parseInt(skin.split('-')[1] ?? '4', 10) || 4;
        const row = Math.floor(i / cols) + 1;
        const col = (i % cols) + 1;
        valueChosenText = isEn
          ? `Row ${row}, Col ${col} (Seat #${i + 1}) → "${name}"`
          : `Hàng ${row}, Cột ${col} (Bàn số ${i + 1}) → "${name}"`;
      } else if (skin === 'WhatToEat') {
        valueChosenText = isEn ? `Dish #${i + 1} → "${name}"` : `Chọn món ăn #${i + 1} → "${name}"`;
      } else if (skin === 'Bingo') {
        valueChosenText = isEn
          ? `Ball #${i + 1} → Ball ${candidate + 1}`
          : `Bóng số #${i + 1} → Bóng số ${candidate + 1}`;
      } else if (skin === 'RandomLetter') {
        valueChosenText = isEn
          ? `Letter #${i + 1} → "${name}"`
          : `Chữ cái #${i + 1} → "${name}"`;
      } else if (skin === 'Dice') {
        const cleanDice = String(participants[candidate] ?? candidate + 1).replace(/_\d+$/, '');
        valueChosenText = isEn
          ? `Die #${i + 1} → Side ${cleanDice}`
          : `Xúc xắc #${i + 1} → Mặt số ${cleanDice}`;
      } else if (skin === 'CoinFlip') {
        const cleanCoin = String(
          participants[candidate] ?? (candidate === 0 ? 'Heads' : 'Tails'),
        ).replace(/_\d+$/, '');
        valueChosenText = isEn
          ? `Coin #${i + 1} → ${cleanCoin}`
          : `Đồng xu #${i + 1} → Mặt ${cleanCoin}`;
      }

      steps.push({
        stepIndex: i + 1,
        label: isEn
          ? `Step ${i + 1} — ${labelPrefix} #${i + 1}`
          : `Bước ${i + 1} — ${labelPrefix} ${i + 1}`,
        inputSeed: shortHash(inputSeed),
        inputSeedFull: inputSeed,
        hashOutput: shortHash(hashHex),
        hashOutputFull: hashHex,
        poolSizeBefore: total - i,
        indexChosen: candidate,
        valueChosen: valueChosenText,
      });
    }

    return { isHashChain: true, hashSteps: steps, directModResult: null };
  }

  if (drawType === 9) {
    const total = param1;
    const steps: HashStep[] = [];
    let tempRandom = seed;
    const maxDisplay = Math.min(Math.max(0, total - 1), 10);

    for (let i = total - 1; i > total - 1 - maxDisplay; i--) {
      const inputSeed = tempRandom.toString();
      const hashHex = solidityKeccak256Uint256Pair(tempRandom, BigInt(i));
      tempRandom = BigInt(hashHex);
      const swapIdx = Number(tempRandom % BigInt(i + 1));
      steps.push({
        stepIndex: total - i,
        label: isEn
          ? `Step ${total - i} — Fisher-Yates Shuffle (i=${i})`
          : `Bước ${total - i} — Hoán vị Fisher-Yates (i=${i})`,
        inputSeed: shortHash(inputSeed),
        inputSeedFull: inputSeed,
        hashOutput: shortHash(hashHex),
        hashOutputFull: hashHex,
        poolSizeBefore: i + 1,
        indexChosen: swapIdx,
        valueChosen: isEn ? `Swap index ${i} ↔ ${swapIdx}` : `Hoán vị vị trí ${i} ↔ ${swapIdx}`,
      });
    }

    return { isHashChain: true, hashSteps: steps, directModResult: null };
  }

  return empty;
}
