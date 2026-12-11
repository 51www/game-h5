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
  }
]
