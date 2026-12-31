import {version,license} from '../../package.json'

export const branding = {
  version,license,
  phase:'Alpha',
  author:'Daniel Dobeš',
  palette:['#034f45','#098f81','#fec23f','#6bd9c9','#c5f1e3'],
  waves:{
    opacity:{plain:0,subtle:.033,balanced:.085,vivid:.16},
    dashboardFactor:.78,
    viewBox:'0 0 1000 100',
    paths:[
      'M0 24 C120 6 214 36 340 24 S540 12 660 23 S870 30 1000 18 V100 H0Z',
      'M0 44 C136 28 220 58 360 44 S575 35 690 45 S870 51 1000 40 V100 H0Z',
      'M0 65 C110 55 252 76 370 65 S560 55 700 66 S900 70 1000 62 V100 H0Z',
      'M0 87 C160 76 245 95 390 85 S588 80 730 87 S870 90 1000 84 V100 H0Z',
    ],
  },
  dashboardArt:{
    sky:['#033e3b','#087e73'],
    glow:['#ffe486','#ecc66c','#fed17e'],
    glowOpacity:.55,
  },
  exportMarks:{
    symbol:['symbol.svg','symbol-dark.svg'],
    signature:['logo.svg','logo-dark.svg'],
    tagline:['tagline.svg','tagline-dark.svg'],
  },
  darkSymbol:import.meta.env.BASE_URL+'brand/symbol-dark.svg',
  symbol:import.meta.env.BASE_URL+'brand/symbol.svg',
  repository:'https://github.com/DobesDaniel/horizon-within',
  name: 'HorizonWithin',
  tagline: 'See beyond. Grow within.',
}
