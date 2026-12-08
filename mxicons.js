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
 /* Garment */
 shirt:{cat:'garment',name:'Shirt',d:'M9 3 L5 5 L3 9 L6 10 V21 H18 V10 L21 9 L19 5 L15 3 L12 6 Z M9 3 L12 6 L15 3'},
 tshirt:{cat:'garment',name:'T-shirt',d:'M8 3 L3 6 L5 10 L7 9 V21 H17 V9 L19 10 L21 6 L16 3 L12 6 Z'},
 pant:{cat:'garment',name:'Pant',d:'M7 3 H17 L18 21 H14 L12 11 L10 21 H6 Z M7 3 V8 H17 V3'},
 dress:{cat:'garment',name:'Dress',d:'M9 3 H15 L14 8 L20 21 H4 L10 8 Z M9 3 L12 6 L15 3'},
 saree:{cat:'garment',name:'Saree',d:'M4 4 H20 V20 H4 Z M4 4 L16 20 M8 4 L20 16'},
 hanger:{cat:'garment',name:'Hanger',d:'M12 3 a2 2 0 1 1 -2 2 M12 6 L3 15 H21 Z'},
 scissors:{cat:'garment',name:'Scissors',d:'M6 6 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M6 14 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M10 8 L21 18 M10 16 L21 6'},
 needle:{cat:'garment',name:'Needle',d:'M4 20 L18 6 M16 4 L20 8 M15 9 L17 7'},
 /* Care / wash */
 handwash:{cat:'care',name:'Hand wash',d:'M3 14 H21 L20 20 H4 Z M6 14 V9 M10 14 V7 M14 14 V9 M18 14 V7 M8 5 C10 3 14 3 16 5'},
 nobleach:{cat:'care',name:'No bleach',d:'M12 3 L21 20 H3 Z M7 8 L17 18 M17 8 L7 18'},
 iron:{cat:'care',name:'Iron',d:'M4 18 H20 L18 9 H8 L5 12 H4 Z M4 18 V21 H20 M8 21 V18'},
 noiron:{cat:'care',name:'No iron',d:'M4 16 H20 L18 8 H8 L5 11 H4 Z M4 16 V19 H20 M7 4 L17 14 M17 4 L7 14'},
 dryclean:{cat:'care',name:'Dry clean',d:C+' M9 17 V7 H13 a3.5 3.5 0 0 1 0 7 H9'},
 notumble:{cat:'care',name:'No tumble dry',d:'M5 5 H19 V19 H5 Z M12 8 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8 M7 7 L17 17 M17 7 L7 17'},
 hangdry:{cat:'care',name:'Hang dry',d:'M3 5 C8 9 16 9 21 5 M12 8 V12 M12 12 L8 16 H16 Z'},
 machinewash:{cat:'care',name:'Machine wash',d:'M4 5 H20 V19 H4 Z M7 9 H17 M6 15 c2 -2 4 2 6 0 2 -2 4 2 6 0'},
 /* Shop */
 cart:{cat:'shop',name:'Cart',d:'M3 5 H6 L9 16 H18 L21 8 H7 M9 19 a1.5 1.5 0 1 0 0 3 a1.5 1.5 0 1 0 0-3 M17 19 a1.5 1.5 0 1 0 0 3 a1.5 1.5 0 1 0 0-3'},
 bag:{cat:'shop',name:'Bag',d:'M6 8 H18 L19 21 H5 Z M9 8 V6 a3 3 0 0 1 6 0 V8'},
 tag:{cat:'shop',name:'Tag',d:'M3 12 L12 3 H21 V12 L12 21 Z M16.5 6.5 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'},
 percent:{cat:'shop',name:'Percent',d:'M6 6 L18 18 M6.5 6 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M13.5 15 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0'},
 rupee:{cat:'shop',name:'Rupee',d:'M7 5 H17 M7 9 H17 M7 5 C13 5 15 7 15 9 H7 M13 9 L7 19'},
 gift:{cat:'shop',name:'Gift',d:'M4 9 H20 V21 H4 Z M4 13 H20 M12 9 V21 M12 9 C8 9 7 3 12 6 C17 3 16 9 12 9 Z'},
 star:{cat:'shop',name:'Star',d:'M12 3 L14.6 8.7 L21 9.5 L16.4 14 L17.6 20.4 L12 17.2 L6.4 20.4 L7.6 14 L3 9.5 L9.4 8.7 Z'},
 heart:{cat:'shop',name:'Heart',d:'M12 20 C4 14 3 8 6.5 5.5 C9 3.8 11 5.5 12 7 C13 5.5 15 3.8 17.5 5.5 C21 8 20 14 12 20 Z'},
 /* Contact */
 phone:{cat:'contact',name:'Phone',d:'M7 3 C5 3 4 4 4 6 C4 14 10 20 18 20 C20 20 21 19 21 17 V15 L16 13 L14 15 C11 14 10 13 9 10 L11 8 L9 3 Z'},
 chat:{cat:'contact',name:'Chat',d:'M4 5 H20 V17 H12 L8 21 V17 H4 Z M8 11 h.1 M12 11 h.1 M16 11 h.1'},
 pin:{cat:'contact',name:'Location pin',d:'M12 22 C12 22 20 14 20 9 a8 8 0 1 0 -16 0 C4 14 12 22 12 22 Z M9 9 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0'},
 mail:{cat:'contact',name:'Mail',d:'M3 6 H21 V18 H3 Z M3 7 L12 14 L21 7'},
 globe:{cat:'contact',name:'Globe',d:C+' M3 12 H21 M12 3 C8 7 8 17 12 21 M12 3 C16 7 16 17 12 21'},
 clock:{cat:'contact',name:'Clock',d:C+' M12 7 V12 L16 14'},
 camera:{cat:'contact',name:'Camera',d:'M4 8 H8 L10 5 H14 L16 8 H20 V19 H4 Z M12 11 a4 4 0 1 0 0 8 a4 4 0 1 0 0-8'},
 check:{cat:'contact',name:'Check',d:'M5 13 L10 18 L20 6'}
};
window.MX_ICONS=MX_ICONS;
})();
