// Original model materials remain intact on the factory finishes.
// Alternate Centenario finishes use colored body panels and black lower/rim accents.
export const BMW_RED='#650004'
export const LAMBO_PURPLE='#330657'
export const LAMBO_GREEN='#075c2b'
export const paintMaterial=(carId,name)=>carId==='porsche'?['CarPaint_flake','ext_Body_Paint'].includes(name):carId==='lambo'?['APEX_Exterior_Carbon','Material','TIRE32'].includes(name):name==='Material_692'
export const blackTrim=(carId,name)=>carId==='lambo'&&['Material','TIRE32'].includes(name)
export const warmRedHeadlight=(carId,paint,showroom)=>showroom&&carId==='bmw'&&paint===BMW_RED
