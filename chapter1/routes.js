// Schematic county stops for the game's compressed road network, not navigation data.
// Coordinates are approximate longitude and latitude for the travel board.
const table=[
 ['Nairobi','Nairobi','central',36.82,-1.29,'NBO'],['Tatu City','Kiambu','central',36.91,-1.14],
 ['Nakuru','Nakuru','rift',36.08,-.3],['Eldoret','Uasin Gishu','highlands',35.27,.52,'EDL'],
 ['Kisumu','Kisumu','lake',34.76,-.10,'KIS'],['Mombasa','Mombasa','coast',39.67,-4.04,'MBA'],
 ['Kitale','Trans Nzoia','highlands',35.0,1.02],['Malindi','Kilifi','coast',40.12,-3.22,'MYD'],
 ['Lamu','Lamu','coast',40.9,-2.27,'LAU'],['Ukunda','Kwale','coast',39.57,-4.28,'UKA'],
 ['Naivasha','Nakuru','rift',36.43,-.72],['Thika','Kiambu','central',37.08,-1.03],
 ['Burnt Forest','Uasin Gishu','highlands',35.42,.22],
 ['Kabarnet','Baringo','rift',35.74,.49],['Bomet','Bomet','highlands',35.34,-.78],
 ['Bungoma','Bungoma','highlands',34.56,.57],['Busia','Busia','lake',34.11,.46],
 ['Iten','Elgeyo Marakwet','rift',35.51,.67],['Embu','Embu','central',37.46,-.54],
 ['Garissa','Garissa','north',39.65,-.45],['Homa Bay','Homa Bay','lake',34.46,-.53],
 ['Isiolo','Isiolo','north',37.58,.35],['Kajiado','Kajiado','savanna',36.79,-1.85],
 ['Kakamega','Kakamega','highlands',34.75,.28],['Kericho','Kericho','highlands',35.29,-.37],
 ['Kerugoya','Kirinyaga','central',37.28,-.50],['Kisii','Kisii','highlands',34.77,-.68],
 ['Kitui','Kitui','savanna',38.01,-1.37],['Nanyuki','Laikipia','central',37.07,.01],
 ['Machakos','Machakos','savanna',37.26,-1.52],['Wote','Makueni','savanna',37.46,-1.78],
 ['Mandera','Mandera','north',41.86,3.94],['Marsabit','Marsabit','north',37.99,2.33],
 ['Meru','Meru','central',37.65,.05],['Migori','Migori','lake',34.47,-1.06],
 ["Murang'a","Murang'a",'central',37.15,-.72],['Kapsabet','Nandi','highlands',35.1,.2],
 ['Narok','Narok','savanna',35.87,-1.08],['Nyamira','Nyamira','highlands',34.93,-.56],
 ['Ol Kalou','Nyandarua','central',36.38,-.27],['Nyeri','Nyeri','central',36.95,-.42],
 ['Maralal','Samburu','north',36.7,1.10],['Siaya','Siaya','lake',34.29,.06],
 ['Voi','Taita Taveta','savanna',38.56,-3.39],['Hola','Tana River','savanna',40.04,-1.5],
 ['Chuka','Tharaka Nithi','central',37.65,-.33],['Lodwar','Turkana','north',35.60,3.12],
 ['Mbale','Vihiga','highlands',34.73,.08],['Wajir','Wajir','north',40.05,1.75],
 ['Kapenguria','West Pokot','highlands',35.11,1.24]
];
export const places=table.map(([name,county,zone,lon,lat,code],id)=>({name,county,zone,lon,lat,code,id}));
export const stop=name=>places.find(p=>p.name===name);
export const airlines={KQ:['Nairobi','Kisumu','Mombasa','Eldoret'],Jambojet:['Nairobi','Eldoret','Kisumu','Mombasa','Malindi','Ukunda','Lamu']};
export function route(from,to){
 const corridor=['Nairobi','Naivasha','Nakuru','Burnt Forest','Eldoret','Kitale'];
 const coast=['Nairobi','Machakos','Voi','Mombasa','Malindi'];
 for(const line of [corridor,coast]){
  const a=line.indexOf(from),b=line.indexOf(to);
  if(a>=0&&b>=0){
   const path=line.slice(Math.min(a,b),Math.max(a,b)+1);
   return a<b?path:path.reverse();
  }
 }
 return [from,to];
}
export function nextStop(origin,side='north'){
 const next={
  Nairobi:['Nakuru','Mombasa','Tatu City','Kisumu'],
  Nakuru:['Eldoret','Nairobi','Nyeri','Kisumu'],
  Eldoret:['Kitale','Nakuru','Iten','Kakamega'],
  'Tatu City':['Thika','Nairobi','Garissa','Nakuru'],
  Mombasa:['Malindi','Ukunda','Lamu','Nairobi']
 };
 const list=next[origin];
 return list?list[['north','south','east','west'].indexOf(side)]:side==='south'?'Nairobi':places[(stop(origin).id+1)%places.length].name;
}
export const centre=z=>3.55*Math.sin(z*.026)*Math.sin(z*.012);
