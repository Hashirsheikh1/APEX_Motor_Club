// Each model's genuine lamp geometry and optical roles, no shared fake light strip.
export const TAIL_LIGHTS={
 porsche:{Tailght_EMISSIVE:{power:2.65,halo:true},EXT_TL_THIRD_BRAKE:{power:1.8,halo:true}},
 lambo:{LIGT_RED:{power:3.0,halo:true}},
 bmw:{Material_739:{power:2.85,halo:true},Material_740:{power:2.4,halo:true},Material_738:{power:.48,halo:false}}
}
// Separate actual front emitter materials for every model.
export const HEAD_LIGHTS={
 porsche:{Headlight_led:{power:3.5,halo:true},EXT_HL_DRL:{power:1.45,halo:false},'EXT_EMISSIVE_BULB.2':{power:1.7,halo:false},EXT_EMISSIVE_STRIP:{power:1.3,halo:false}},
 lambo:{LIGT_BLC:{power:3.5,halo:true}},
 bmw:{Material_161:{power:3.35,halo:true},Material_716:{power:1.9,halo:true},Material_776:{power:1.5,halo:false}}
}
