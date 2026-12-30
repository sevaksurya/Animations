export const scenes = [
  {
    path: 'forest',
    title: 'Forest River',
    description: 'Click to guide the fox across the river.',
    loadComponent: () => import('./forest-demo').then((m) => m.ForestDemo),
  },
  {
    path: 'lotus',
    title: 'Lotus Lock',
    description: 'Enter a PIN to open the pond journal.',
    loadComponent: () => import('./lotus/public-api').then((m) => m.LotusPage),
  },
  {
    path: 'cryptex',
    title: 'Cryptex',
    description: 'Turn the rings to reveal a hidden scroll.',
    loadComponent: () => import('./cryptex/public-api').then((m) => m.CryptexPage),
  },
  {
    path: 'forest-home',
    title: 'Forest Home',
    description: 'Lead the fox over the stones with your pointer or a tap.',
    loadComponent: () => import('./forest-home/public-api').then((m) => m.ForestHomePage),
  },
  {
    path: 'rally',
    title: 'Loading Rally',
    description: 'Move the paddle to hit the ball.',
    loadComponent: () => import('./rally/public-api').then((m) => m.RallyPage),
  },
  {
    path: 'butterflies',
    title: 'Butterfly Trail',
    description: 'Draw a trail of light for butterflies to follow.',
    loadComponent: () => import('./butterflies/public-api').then((m) => m.ButterfliesPage),
  },
];
