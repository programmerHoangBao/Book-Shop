export interface ShelfBook {
  id: string
  title: string
  author: string
  cover: 'garden' | 'sea' | 'clock'
  opening: string
}

// Local editorial selections for the starter page.
export const readingShelf: ShelfBook[] = [
  {
    id: 'pride-and-prejudice',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    cover: 'garden',
    opening:
      'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
  },
  {
    id: 'moby-dick',
    title: 'Moby-Dick',
    author: 'Herman Melville',
    cover: 'sea',
    opening:
      'Call me Ishmael. Some years ago—never mind how long precisely—having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.',
  },
  {
    id: 'the-time-machine',
    title: 'The Time Machine',
    author: 'H. G. Wells',
    cover: 'clock',
    opening:
      'The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us.',
  },
]
