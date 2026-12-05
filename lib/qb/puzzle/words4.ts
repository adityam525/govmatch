// Common four-letter words. A permutation counts as a word only if it is in this list.
// prisma/check-digits.ts checks that every entry is a lowercase four-letter word the system dictionary also has.
export const COMMON4: string[] = (
  'able acid aged also area army away '
  + 'baby back ball band bank base bath bear beat been bell belt best bill bird blow blue boat body bone book born both bowl bulk burn bush busy '
  + 'call calm came camp card care case cash cast cell chat chip city clay club coal coat code cold come cook cool cope copy core cost crew crop '
  + 'dark data date dawn days dead deal dear debt deep deny desk dial diet dirt dish disk door dose down draw drew drop drug dual duty '
  + 'each earn ease east easy edge else even ever evil exit '
  + 'face fact fail fair fall farm fast fate fear feed feel fell felt file fill film find fine fire firm fish five flat flow food foot form fort four free from fuel full fund '
  + 'gain game gate gave gear gift girl give glad goal goes gold gone good gray grew grow gulf '
  + 'hair half hall hand hard hare harm hate have head hear heat hell help here hero high hill hire hold hole holy home hope horn host hour huge hung hunt hurt '
  + 'idea inch into iron item join joke jump jury just '
  + 'keen keep kept kick kill kind king knee knew know '
  + 'lack lady laid lake lamp land lane last late lead leaf lean left less lick life lift like line link list live load loan lock lone long look lord lose loss lost loud love luck '
  + 'made mail main make male mall many mark mass mate meal mean meat meet melt mend mere mild mile milk mill mind mine miss mode mood moon more most move much must '
  + 'name near neat neck need nest news next nice nine none noon nose note '
  + 'once only onto open oral over '
  + 'pace pack page pain pair palm park part pass past path peak pick pile pine pink pipe plan play plot plus poem pole poll pond pool poor port pose post pour pray pull pump pure push '
  + 'race rail rain rank rare rate read real rear rely rent rest rice rich ride ring rise risk road rock role roll roof room root rope rose rule rush '
  + 'safe said sail sake sale salt same sand save seal seat seed seek seem seen self sell send sent ship shop shot show shut sick side sign silk sing sink site size skin slip slow snow soft soil sold sole some song soon sort soul soup spin spot star stay stem step stop such suit sure swim '
  + 'tail take tale talk tall tank tape task team tear tell tend tent term test text than that them then they thin this thus tide tidy tied till time tiny tire told tone took tool tour town trap tree trim trip true tube tune turn twin type '
  + 'unit upon urge used user vary vast very view vote '
  + 'wage wait wake walk wall want ward warm warn wash wave ways weak wear week well went were west what when whom wide wife wild will wind wine wing wire wise wish with wolf wood wool word wore work worm worn '
  + 'yard yarn year your zero zone'
).split(' ');

// Real words the system dictionary lacks. Letters that can make one of these are never used in a question.
export const EXCLUDE: string[] = ['feet', 'hang', 'held', 'paid'];
