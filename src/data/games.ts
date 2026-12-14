export interface GameMeta {
  /** 路由路径 */
  path: string
  /** 名称 */
  name: string
  /** 一句话简介 */
  desc: string
  /** 封面 emoji */
  icon: string
  /** 分类标签 */
  tag: '聚会' | '反应' | '益智' | '休闲'
  /** 玩家人数说明 */
  players: string
  /** 主题渐变色 */
  theme: string
}

export const games: GameMeta[] = [
  {
    path: '/undercover',
    name: '谁是卧底',
    desc: '一台手机传着玩，找出拿到不同词的那个人',
    icon: '🕵️',
    tag: '聚会',
    players: '4 人以上',
    theme: 'from-[#FF9A5A] to-[#F2721F]'
  },
  {
    path: '/number-bomb',
    name: '数字炸弹',
    desc: '轮流猜数字，踩到炸弹的人就输啦',
    icon: '💣',
    tag: '聚会',
    players: '2 人以上',
    theme: 'from-[#FF7B7B] to-[#E14B4B]'
  },
  {
    path: '/draw-guess',
    name: '你画我猜',
    desc: '传手机轮流作画，看谁先猜出题目',
    icon: '🎨',
    tag: '聚会',
    players: '2 人以上',
    theme: 'from-[#FFB1BF] to-[#E5647E]'
  },
  {
    path: '/tictactoe',
    name: '井字棋',
    desc: '三子连成一线，双人对战或挑战电脑',
    icon: '⭕',
    tag: '益智',
    players: '2 人 / 人机',
    theme: 'from-[#B7E38A] to-[#6FAF3A]'
  },
  {
    path: '/whack-a-mole',
    name: '打地鼠',
    desc: '30 秒内敲到更多地鼠，比拼手速',
    icon: '🔨',
    tag: '反应',
    players: '1 人',
    theme: 'from-[#7BD88F] to-[#3BA55C]'
  },
  {
    path: '/memory',
    name: '记忆翻牌',
    desc: '翻开两张一样的图案，考验记忆力',
    icon: '🃏',
    tag: '益智',
    players: '1 人 / 轮流',
    theme: 'from-[#6FC4F5] to-[#2E86C1]'
  },
  {
    path: '/snake',
    name: '贪吃蛇',
    desc: '吃果子变长，别撞墙也别咬到自己',
    icon: '🐍',
    tag: '休闲',
    players: '1 人',
    theme: 'from-[#3FC8B4] to-[#159483]'
  },
  {
    path: '/2048',
    name: '2048',
    desc: '滑动合并相同数字，挑战 2048 方块',
    icon: '🔢',
    tag: '益智',
    players: '1 人',
    theme: 'from-[#FFC564] to-[#E99B17]'
  },
  {
    path: '/match3',
    name: '消消乐',
    desc: '交换相邻水果，三个连成线就能消掉',
    icon: '🍬',
    tag: '休闲',
    players: '1 人',
    theme: 'from-[#FFB3C8] to-[#E8638A]'
  },
  {
    path: '/tetris',
    name: '俄罗斯方块',
    desc: '堆叠方块消掉整行，越玩越快',
    icon: '🧱',
    tag: '休闲',
    players: '1 人',
    theme: 'from-[#9BE0D6] to-[#2AA695]'
  },
  {
    path: '/gomoku',
    name: '五子棋',
    desc: '15 路棋盘连成五子，可挑战电脑',
    icon: '⚫',
    tag: '益智',
    players: '2 人 / 人机',
    theme: 'from-[#E8D6B8] to-[#B08A57]'
  },
  {
    path: '/idiom-chain',
    name: '成语接龙',
    desc: '60 秒限时，尾字接首字看谁接得快',
    icon: '📜',
    tag: '益智',
    players: '1 人 / 轮流',
    theme: 'from-[#FFDDB0] to-[#C9772E]'
  }
]
