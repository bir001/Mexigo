/* PRO LABEL STUDIO: original inline icon set (24x24, stroke only).
   Lazy-loaded only when the icon picker or an icon element needs it. */
(function(){
const C='M3 12 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0';
const MX_ICONS={
 /* Jewellery */
 ring:{cat:'jewellery',name:'Ring',d:'M7 4 H17 L21 8 L12 12 L3 8 Z M8 13 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0'},
 necklace:{cat:'jewellery',name:'Necklace',d:'M4 5 C4 18 20 18 20 5 M12 15 L10 18 L12 21 L14 18 Z'},
 earring:{cat:'jewellery',name:'Earring',d:'M9 4 a3 3 0 0 1 6 0 M12 7 V11 M9 17 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0'},
 bangle:{cat:'jewellery',name:'Bangle',d:'M3 12 a9 5 0 1 0 18 0 a9 5 0 1 0 -18 0 M6 12 a6 3 0 1 0 12 0 a6 3 0 1 0 -12 0'},
 gem:{cat:'jewellery',name:'Gem',d:'M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21 M7 4 L10 9 L12 21 M17 4 L14 9 L12 21'},
 crown:{cat:'jewellery',name:'Crown',d:'M3 18 L5 7 L9 12 L12 5 L15 12 L19 7 L21 18 Z M3 18 H21'},
 pendant:{cat:'jewellery',name:'Pendant',d:'M5 3 L12 9 L19 3 M12 9 V12 M9 17 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0'},
 chain:{cat:'jewellery',name:'Chain',d:'M4 12 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0 M12 12 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0 M8 12 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0'},
 /* Jewellery (set 2) */
 stud:{cat:'jewellery',name:'Stud earring',d:'M9 10 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M12 13 V17 M9 19 a3 1.5 0 1 0 6 0 a3 1.5 0 1 0 -6 0'},
 jhumka:{cat:'jewellery',name:'Jhumka',d:'M8 3 H16 M12 3 V7 M7 13 C7 7 17 7 17 13 Z M7 13 H17 M9 16 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M13 16 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M11 19 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'},
 nosepin:{cat:'jewellery',name:'Nose pin',d:'M8 12 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M18 8 L21 5 M20 4 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0'},
 mangalsutra:{cat:'jewellery',name:'Mangalsutra',d:'M4 5 C4 14 20 14 20 5 M12 11 V14 M9 18 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M12 14 V15'},
 anklet:{cat:'jewellery',name:'Anklet',d:'M4 12 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M9 12 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M14 12 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M12 14 V17 M10 19 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0'},
 brooch:{cat:'jewellery',name:'Brooch',d:'M12 6 a5 4 0 1 0 0 8 a5 4 0 1 0 0-8 M12 2 V4 M12 16 V18 M7 10 H4 M20 10 H17 M8 6 L6 4 M16 14 L18 16'},
 diamond:{cat:'jewellery',name:'Diamond',d:'M5 5 H19 L21 9 L12 20 L3 9 Z M3 9 H21 M8 5 L12 20 M16 5 L12 20 M5 5 L3 9 M19 5 L21 9'},
 goldbar:{cat:'jewellery',name:'Gold bar',d:'M5 9 L15 6 L20 9 L10 12 Z M5 9 V15 L10 18 V12 M20 9 V15 L10 18 M10 12 L20 9'},
 /* Garment */
 shirt:{cat:'garment',name:'Shirt',d:'M9 3 L5 5 L3 9 L6 10 V21 H18 V10 L21 9 L19 5 L15 3 L12 6 Z M9 3 L12 6 L15 3'},
 tshirt:{cat:'garment',name:'T-shirt',d:'M8 3 L3 6 L5 10 L7 9 V21 H17 V9 L19 10 L21 6 L16 3 L12 6 Z'},
 pant:{cat:'garment',name:'Pant',d:'M7 3 H17 L18 21 H14 L12 11 L10 21 H6 Z M7 3 V8 H17 V3'},
 dress:{cat:'garment',name:'Dress',d:'M9 3 H15 L14 8 L20 21 H4 L10 8 Z M9 3 L12 6 L15 3'},
 saree:{cat:'garment',name:'Saree',d:'M4 4 H20 V20 H4 Z M4 4 L16 20 M8 4 L20 16'},
 hanger:{cat:'garment',name:'Hanger',d:'M12 3 a2 2 0 1 1 -2 2 M12 6 L3 15 H21 Z'},
 scissors:{cat:'garment',name:'Scissors',d:'M6 6 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M6 14 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M10 8 L21 18 M10 16 L21 6'},
 needle:{cat:'garment',name:'Needle',d:'M4 20 L18 6 M16 4 L20 8 M15 9 L17 7'},
 /* Garment (set 2) */
 kurta:{cat:'garment',name:'Kurta',d:'M9 3 L5 5 L3 9 L6 10 V21 H18 V10 L21 9 L19 5 L15 3 L12 7 Z M9 3 L12 7 L15 3 M12 7 V21'},
 jeans:{cat:'garment',name:'Jeans',d:'M6 3 H18 L19 21 H14 L12 11 L10 21 H5 Z M6 7 H18 M8 7 L9 10 H6 M16 7 L15 10 H18'},
 skirt:{cat:'garment',name:'Skirt',d:'M9 3 H15 L17 9 L21 21 H3 L7 9 Z M9 3 L10 9 H14 L15 3 M7 9 H17'},
 jacket:{cat:'garment',name:'Jacket',d:'M8 3 L4 5 L5 21 H19 L20 5 L16 3 L12 9 Z M8 3 L10 9 L12 9 M16 3 L14 9 L12 9 M12 9 V21 M5 13 H8 M16 13 H19'},
 cap:{cat:'garment',name:'Cap',d:'M5 14 a7 7 0 0 1 14 0 Z M5 14 H19 M19 14 L22 16 H14 M12 7 V14'},
 socks:{cat:'garment',name:'Socks',d:'M9 3 H15 V13 L19 16 a3 3 0 0 1 -3 5 L9 17 Z M9 7 H15'},
 button:{cat:'garment',name:'Button',d:'M7 12 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M10 10 h.1 M14 10 h.1 M10 14 h.1 M14 14 h.1'},
 zip:{cat:'garment',name:'Zip',d:'M10 3 H14 L15 7 H9 Z M9 7 V20 M15 7 V20 M9 10 H15 M9 13 H15 M9 16 H15'},
 /* Care / wash */
 handwash:{cat:'care',name:'Hand wash',d:'M3 14 H21 L20 20 H4 Z M6 14 V9 M10 14 V7 M14 14 V9 M18 14 V7 M8 5 C10 3 14 3 16 5'},
 nobleach:{cat:'care',name:'No bleach',d:'M12 3 L21 20 H3 Z M7 8 L17 18 M17 8 L7 18'},
 iron:{cat:'care',name:'Iron',d:'M4 18 H20 L18 9 H8 L5 12 H4 Z M4 18 V21 H20 M8 21 V18'},
 noiron:{cat:'care',name:'No iron',d:'M4 16 H20 L18 8 H8 L5 11 H4 Z M4 16 V19 H20 M7 4 L17 14 M17 4 L7 14'},
 dryclean:{cat:'care',name:'Dry clean',d:C+' M9 17 V7 H13 a3.5 3.5 0 0 1 0 7 H9'},
 notumble:{cat:'care',name:'No tumble dry',d:'M5 5 H19 V19 H5 Z M12 8 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8 M7 7 L17 17 M17 7 L7 17'},
 hangdry:{cat:'care',name:'Hang dry',d:'M3 5 C8 9 16 9 21 5 M12 8 V12 M12 12 L8 16 H16 Z'},
 machinewash:{cat:'care',name:'Machine wash',d:'M4 5 H20 V19 H4 Z M7 9 H17 M6 15 c2 -2 4 2 6 0 2 -2 4 2 6 0'},
 /* Care / wash (set 2) */
 wash30:{cat:'care',name:'Wash 30',d:'M4 7 H20 L18 19 H6 Z M8 7 V5 H16 V7 M6 11 H18 M7 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M11 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M15 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'},
 wash40:{cat:'care',name:'Wash 40',d:'M4 7 H20 L18 19 H6 Z M8 7 V5 H16 V7 M6 11 H18 M7 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M10 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M13 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M16 14 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'},
 nowash:{cat:'care',name:'No wash',d:'M4 7 H20 L18 19 H6 Z M8 7 V5 H16 V7 M6 11 H18 M5 5 L19 21'},
 nowring:{cat:'care',name:'No wring',d:'M4 10 C8 6 10 14 14 10 C16 8 18 8 20 10 M4 15 C8 11 10 19 14 15 C16 13 18 13 20 15 M5 5 L19 21'},
 tumble:{cat:'care',name:'Tumble dry',d:'M5 4 H19 V20 H5 Z M5 8 H19 M12 11 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8 M9 15 C11 13 13 17 15 15'},
 flatdry:{cat:'care',name:'Flat dry',d:'M5 8 H19 V18 H5 Z M5 13 H19 M8 20 H16'},
 steamiron:{cat:'care',name:'Steam iron',d:'M4 17 H20 L18 10 H8 L5 13 H4 Z M4 17 V20 H20 M9 7 C7 5 9 3 9 3 M13 7 C11 5 13 3 13 3 M17 7 C15 5 17 3 17 3'},
 bleachok:{cat:'care',name:'Bleach ok',d:'M12 3 L21 20 H3 Z M7 14 L10 17 L16 10'},
 /* Shop */
 cart:{cat:'shop',name:'Cart',d:'M3 5 H6 L9 16 H18 L21 8 H7 M9 19 a1.5 1.5 0 1 0 0 3 a1.5 1.5 0 1 0 0-3 M17 19 a1.5 1.5 0 1 0 0 3 a1.5 1.5 0 1 0 0-3'},
 bag:{cat:'shop',name:'Bag',d:'M6 8 H18 L19 21 H5 Z M9 8 V6 a3 3 0 0 1 6 0 V8'},
 tag:{cat:'shop',name:'Tag',d:'M3 12 L12 3 H21 V12 L12 21 Z M16.5 6.5 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'},
 percent:{cat:'shop',name:'Percent',d:'M6 6 L18 18 M6.5 6 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M13.5 15 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0'},
 rupee:{cat:'shop',name:'Rupee',d:'M7 5 H17 M7 9 H17 M7 5 C13 5 15 7 15 9 H7 M13 9 L7 19'},
 gift:{cat:'shop',name:'Gift',d:'M4 9 H20 V21 H4 Z M4 13 H20 M12 9 V21 M12 9 C8 9 7 3 12 6 C17 3 16 9 12 9 Z'},
 star:{cat:'shop',name:'Star',d:'M12 3 L14.6 8.7 L21 9.5 L16.4 14 L17.6 20.4 L12 17.2 L6.4 20.4 L7.6 14 L3 9.5 L9.4 8.7 Z'},
 heart:{cat:'shop',name:'Heart',d:'M12 20 C4 14 3 8 6.5 5.5 C9 3.8 11 5.5 12 7 C13 5.5 15 3.8 17.5 5.5 C21 8 20 14 12 20 Z'},
 /* Shop (set 2) */
 basket:{cat:'shop',name:'Basket',d:'M4 10 H20 L18 20 H6 Z M8 10 L10 4 M16 10 L14 4 M8 13 V17 M12 13 V17 M16 13 V17'},
 barcode:{cat:'shop',name:'Barcode',d:'M4 8 V20 M7 8 V20 M9 8 V14 M11 8 V20 M14 8 V14 M16 8 V20 M19 8 V20 M4 6 H20'},
 qr:{cat:'shop',name:'QR',d:'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M6 6 h1 M16 6 h1 M6 16 h1 M14 14 H16 V16 H14 Z M18 14 V16 M14 18 H16 M18 18 V20'},
 receipt:{cat:'shop',name:'Receipt',d:'M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z M9 7 H15 M9 11 H15 M9 15 H13'},
 truck:{cat:'shop',name:'Truck',d:'M2 8 H14 V17 H2 Z M14 11 H18 L21 14 V17 H14 Z M6 20 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M16 20 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0'},
 box:{cat:'shop',name:'Box',d:'M4 8 L12 4 L20 8 V18 L12 22 L4 18 Z M4 8 L12 12 L20 8 M12 12 V22'},
 saletag:{cat:'shop',name:'Sale tag',d:'M3 12 L12 3 H21 V12 L12 21 Z M16.5 6.5 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M8 16 L16 8'},
 newbadge:{cat:'shop',name:'New badge',d:'M12 2 L14.5 5 L18 4 L18.5 8 L22 10 L20 13 L21 17 L17 18 L15 22 L12 20 L9 22 L7 18 L3 17 L4 13 L2 10 L5.5 8 L6 4 L9.5 5 Z'},
 /* Contact */
 phone:{cat:'contact',name:'Phone',d:'M7 3 C5 3 4 4 4 6 C4 14 10 20 18 20 C20 20 21 19 21 17 V15 L16 13 L14 15 C11 14 10 13 9 10 L11 8 L9 3 Z'},
 chat:{cat:'contact',name:'Chat',d:'M4 5 H20 V17 H12 L8 21 V17 H4 Z M8 11 h.1 M12 11 h.1 M16 11 h.1'},
 pin:{cat:'contact',name:'Location pin',d:'M12 22 C12 22 20 14 20 9 a8 8 0 1 0 -16 0 C4 14 12 22 12 22 Z M9 9 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0'},
 mail:{cat:'contact',name:'Mail',d:'M3 6 H21 V18 H3 Z M3 7 L12 14 L21 7'},
 globe:{cat:'contact',name:'Globe',d:C+' M3 12 H21 M12 3 C8 7 8 17 12 21 M12 3 C16 7 16 17 12 21'},
 clock:{cat:'contact',name:'Clock',d:C+' M12 7 V12 L16 14'},
 camera:{cat:'contact',name:'Camera',d:'M4 8 H8 L10 5 H14 L16 8 H20 V19 H4 Z M12 11 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8'},
 check:{cat:'contact',name:'Check',d:'M5 13 L10 18 L20 6'},
 /* Contact (set 2) */
 emailat:{cat:'contact',name:'Email at',d:C+' M15 12 a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0 M15 12 V14 a2 2 0 0 0 4 0 V12'},
 weblink:{cat:'contact',name:'Web link',d:'M9 15 L15 9 M9 12 L6 15 a3.5 3.5 0 0 0 5 5 L14 17 M15 12 L18 9 a3.5 3.5 0 0 0 -5 -5 L10 7'},
 share:{cat:'contact',name:'Share',d:'M18 5 a2 2 0 1 0 0 4 a2 2 0 1 0 0-4 M6 10 a2 2 0 1 0 0 4 a2 2 0 1 0 0-4 M18 15 a2 2 0 1 0 0 4 a2 2 0 1 0 0-4 M8 11 L16 8 M8 13 L16 16'},
 call:{cat:'contact',name:'Call',d:'M6 3 C4 3 3 5 3 7 C3 14 10 21 17 21 C19 21 21 20 21 18 L18 15 L15 17 C11 15 9 13 7 9 L9 6 Z M14 4 C17 5 19 7 20 10'},
 map:{cat:'contact',name:'Map',d:'M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z M9 4 V18 M15 6 V20'},
 calendar:{cat:'contact',name:'Calendar',d:'M4 6 H20 V20 H4 Z M4 10 H20 M8 3 V7 M16 3 V7 M8 14 H10 M13 14 H15 M8 17 H10'},
 user:{cat:'contact',name:'User',d:'M12 4 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8 M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21'},
 shopfront:{cat:'contact',name:'Shop front',d:'M4 8 L6 4 H18 L20 8 Z M4 8 V20 H20 V8 M9 20 V13 H15 V20 M8 8 V20 M16 8 V20'}
};
window.MX_ICONS=MX_ICONS;
})();
