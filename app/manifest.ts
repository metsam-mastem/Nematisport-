import type { MetadataRoute } from "next";
export default function manifest():MetadataRoute.Manifest{
 return {id:"/",name:"Nematisport Local",short_name:"Nematisport",description:"Local-first sportswear, printing and business workspace.",start_url:"/",scope:"/",display:"standalone",background_color:"#f2f1eb",theme_color:"#20231e",orientation:"portrait-primary",lang:"fa",dir:"rtl",icons:[{src:"/icons/nematisport.svg",sizes:"any",type:"image/svg+xml",purpose:"any maskable"}]};
}
