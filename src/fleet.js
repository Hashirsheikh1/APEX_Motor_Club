import {BMW_RED,LAMBO_PURPLE,LAMBO_GREEN} from './finishes.js'
const base=import.meta.env?.BASE_URL??'/'
export const FLEET=[
 {id:'porsche',brand:'Porsche',model:'911 GT3 RS',edition:'Weissach',word:'GT3 RS',finish:'Pearl silver',paint:'#d9dde0',file:'gt3-silver-rigged.glb',badge:'porsche-crest.png',theme:'silver',accent:'#a3adb1',heading:'Beyond ordinary.',traits:[['525','PS','Power output'],['3.2','s','0–100 km/h'],['296','km/h','Top speed'],['4.0','L','Flat-six']],wing:true,price:null,currency:'USD',slug:'porsche-911-gt3-rs'},
 {id:'lambo',brand:'Lamborghini',model:'Centenario LP 770-4',edition:'LP 770-4',word:'CENTENARIO',finish:'Carbon & gold',paint:'#26282a',file:'lambo.glb',badge:'lambo.png',theme:'carbon',accent:'#b99c55',heading:'Nothing restrained.',wheelRadii:[.340,.378],traits:[['V12','','Engine'],['AWD','','Drive layout'],['Carbon','','Bodywork'],['LP 770-4','','Model']],price:null,currency:'USD',slug:'lamborghini-centenario'},
 {id:'bmw',brand:'BMW',model:'M4 Competition',edition:'2021',word:'M4',finish:'Original black',paint:'#23262b',file:'bmw.glb',badge:'bmw.png',theme:'original-bmw',accent:'#7b98ba',heading:'A bolder expression.',wheelRadii:[.344,.344],traits:[['M4','','Model'],['Competition','','Specification'],['Coupe','','Body style'],['2021','','Model year']],price:null,currency:'USD',slug:'bmw-m4-competition'}
].map(c=>({...c,url:base+'models/'+c.file,logo:base+'branding/'+c.badge,thumb:base+'cars/'+c.id+'.png',editorial:base+'cars/editorial/'+c.id+'.webp'}))
export const colorsFor=c=>c.id==='porsche'?[[c.finish,c.paint],['Graphite','#36383c'],['Deep carmine','#8c071e'],['Ice blue','#8ca7ba']]:c.id==='lambo'?[[c.finish,c.paint],['Violet & black',LAMBO_PURPLE],['Green & black',LAMBO_GREEN]]:[[c.finish,c.paint],['Pearl silver','#d9dde0'],['Dark racing red',BMW_RED]]
export const paintSwatch=(c,color)=>c.id==='lambo'?'linear-gradient(135deg,'+(color===c.paint?'#141418':color)+' 0 65%,'+(color===c.paint?'#d9aa00':'#111114')+' 65%)':color
export const priceFor=c=>c.price==null?'Price on request':new Intl.NumberFormat('en-US',{style:'currency',currency:c.currency,maximumFractionDigits:0}).format(c.price)
export const paintThemeIndex=(c,i)=>i===0?(c.id==='porsche'?0:1):c.id==='porsche'?i:c.id==='lambo'?i===1?4:5:i===1?0:2
export const vehicleHref=c=>'#vehicle/'+c.slug
export const vehicleFromHash=hash=>FLEET.find(c=>vehicleHref(c)===hash)??null
export const genericChapters=c=>[
 {word:'AERO',eyebrow:'01 / AERODYNAMICS',title:'Every line. A purpose.',copy:'Explore the proportions, intake shapes and sculpted surfaces of the '+c.model+'.'},
 {word:'POWER',eyebrow:'02 / POWERTRAIN',title:'Built to move.',copy:'A closer look at the distinctive character of this '+c.brand+'.'},
 {word:'PRECISION',eyebrow:'03 / HANDLING',title:'Made for the apex.',copy:'Follow the chassis through a focused cinematic driving sequence.'},
 {word:'BALANCE',eyebrow:'04 / CHASSIS',title:'Feel every corner.',copy:'Study the stance and wheel movement as the camera follows the car.'},
 {word:'DRIFT',eyebrow:'05 / CONTROL',title:'Find the limit.',copy:'A cinematic view of the '+c.model+' rotating through the corner.'},
 {word:'FOCUS',eyebrow:'06 / THE FINAL APPROACH',title:'Composure in motion.',copy:'Back on line. Bringing every last metre to a measured stop.'}
]
