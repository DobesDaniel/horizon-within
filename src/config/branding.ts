import {version,license} from '../../package.json'

export const branding = {
  version,license,
  phase:'Alpha',
  author:'Daniel Dobeš',
  palette:['#034f45','#098f81','#fec23f','#6bd9c9','#c5f1e3'],
  dashboardArt:{
    sky:['#033e3b','#087e73'],
    sea:['#61d8c6','#159f90'],
    foam:['#c6f4e5','#85dfcf'],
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
