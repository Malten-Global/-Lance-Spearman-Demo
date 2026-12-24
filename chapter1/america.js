// These are fictional dispatch routes. A station can serve more than one city.
const rows=`Baltimore|MD|BWI|Inner Harbor|harbor
Washington|DC|DCA|The Wharf|harbor
Philadelphia|PA|PHL|Old City|metro
Boston|MA|BOS|Seaport|harbor
Chicago|IL|ORD|Riverwalk|lakes
Detroit|MI|DTW|Rivertown|lakes
Cleveland|OH|CLE|North Coast Harbor|lakes
Atlanta|GA|ATL|Peachtree Street|south
Miami|FL|MIA|Bayside|coast
Los Angeles|CA|LAX|Broadway|coast
San Francisco|CA|SFO|Embarcadero|harbor
Seattle|WA|SEA|Pioneer Square|harbor
Houston|TX|IAH|Market Square|south
Dallas|TX|DFW|Deep Ellum|metro
Las Vegas|NV|LAS|Fremont Street|desert
Denver|CO|DEN|Union Station|hills
Phoenix|AZ|PHX|Roosevelt Row|desert
San Diego|CA|SAN|Gaslamp Quarter|coast
New Orleans|LA|MSY|French Quarter|south
Nashville|TN|BNA|Music Row|south
Pittsburgh|PA|PIT|Strip District|hills
Minneapolis|MN|MSP|North Loop|lakes
Portland|OR|PDX|Pearl District|hills
Charlotte|NC|CLT|Uptown|south
Austin|TX|AUS|South Congress|south
San Antonio|TX|SAT|River Walk|south
St. Louis|MO|STL|Riverfront|metro
Orlando|FL|MCO|Lake Eola|lakes
Tampa|FL|TPA|Channel District|coast
Jacksonville|FL|JAX|Southbank|harbor
San Jose|CA|SJC|San Pedro Square|hills
Oakland|CA|OAK|Jack London Square|harbor
Sacramento|CA|SMF|Capitol Mall|metro
Long Beach|CA|LGB|Shoreline Village|harbor
Anaheim|CA|SNA|Packing District|coast
Irvine|CA|SNA|Spectrum|coast
Santa Ana|CA|SNA|Fourth Street|coast
Riverside|CA|ONT|Mission Inn Avenue|hills
San Bernardino|CA|ONT|Route 66|hills
Bakersfield|CA|BFL|Chester Avenue|desert
Fresno|CA|FAT|Tower District|hills
Stockton|CA|SCK|Weber Point|harbor
Chula Vista|CA|SAN|Bayfront|coast
San Mateo|CA|SFO|Third Avenue|coast
Fort Worth|TX|DFW|Sundance Square|metro
Arlington|TX|DFW|Stadium District|south
El Paso|TX|ELP|San Jacinto Plaza|desert
Corpus Christi|TX|CRP|Marina District|coast
Lubbock|TX|LBB|Depot District|desert
Plano|TX|DFW|Legacy Drive|metro
Irving|TX|DFW|Las Colinas|south
Laredo|TX|LRD|San Agustin Plaza|desert
McAllen|TX|MFE|Main Street|south
Amarillo|TX|AMA|Polk Street|desert
Albuquerque|NM|ABQ|Old Town|desert
Santa Fe|NM|SAF|The Plaza|desert
Tucson|AZ|TUS|Fourth Avenue|desert
Mesa|AZ|AZA|Main Street|desert
Scottsdale|AZ|PHX|Old Town|desert
Chandler|AZ|PHX|San Marcos Square|desert
Glendale|AZ|PHX|Westgate|desert
Gilbert|AZ|AZA|Heritage District|desert
Henderson|NV|LAS|Water Street|desert
Reno|NV|RNO|Riverwalk|hills
Oklahoma City|OK|OKC|Bricktown|metro
Tulsa|OK|TUL|Blue Dome District|metro
Kansas City|MO|MCI|Crossroads|metro
Wichita|KS|ICT|Old Town|metro
Omaha|NE|OMA|Old Market|metro
Lincoln|NE|LNK|Haymarket|metro
Des Moines|IA|DSM|East Village|metro
Milwaukee|WI|MKE|Historic Third Ward|lakes
Madison|WI|MSN|State Street|lakes
St. Paul|MN|MSP|Lowertown|lakes
Indianapolis|IN|IND|Monument Circle|metro
Fort Wayne|IN|FWA|Riverfront|lakes
Columbus|OH|CMH|Short North|metro
Cincinnati|OH|CVG|The Banks|hills
Toledo|OH|TOL|Warehouse District|lakes
Akron|OH|CAK|Main Street|hills
Canton|OH|CAK|Market Avenue|hills
Dayton|OH|DAY|Oregon District|metro
Grand Rapids|MI|GRR|Monroe Center|lakes
Louisville|KY|SDF|Whiskey Row|south
Lexington|KY|LEX|Cheapside|south
Memphis|TN|MEM|Beale Street|south
Knoxville|TN|TYS|Market Square|hills
Chattanooga|TN|CHA|North Shore|hills
Birmingham|AL|BHM|Railroad Park|south
Huntsville|AL|HSV|Big Spring Park|south
Mobile|AL|MOB|Dauphin Street|harbor
Montgomery|AL|MGM|Riverfront|south
Jackson|MS|JAN|Farish Street|south
Little Rock|AR|LIT|River Market|south
Baton Rouge|LA|BTR|Third Street|south
Shreveport|LA|SHV|Texas Street|south
Savannah|GA|SAV|River Street|harbor
Augusta|GA|AGS|Broad Street|south
Charleston|SC|CHS|King Street|harbor
Columbia|SC|CAE|The Vista|south
Greenville|SC|GSP|West End|south
Raleigh|NC|RDU|Warehouse District|south
Durham|NC|RDU|American Tobacco District|south
Greensboro|NC|GSO|Elm Street|south
Winston-Salem|NC|GSO|Trade Street|south
Asheville|NC|AVL|Pack Square|hills
Virginia Beach|VA|ORF|Oceanfront|coast
Norfolk|VA|ORF|Waterside|harbor
Chesapeake|VA|ORF|Greenbrier|coast
Richmond|VA|RIC|Shockoe Slip|south
Alexandria|VA|DCA|Old Town|harbor
Charleston|WV|CRW|Capitol Street|hills
Annapolis|MD|BWI|City Dock|harbor
Frederick|MD|BWI|Carroll Creek|hills
Towson|MD|BWI|York Road|metro
Owings Mills|MD|BWI|Metro Centre|metro
Wilmington|DE|ILG|Riverfront|harbor
Newark|NJ|EWR|Ironbound|metro
Jersey City|NJ|EWR|Exchange Place|harbor
Atlantic City|NJ|ACY|Boardwalk|coast
Allentown|PA|ABE|Hamilton Street|hills
Harrisburg|PA|MDT|Front Street|hills
Buffalo|NY|BUF|Canalside|lakes
Rochester|NY|ROC|East End|lakes
Albany|NY|ALB|State Street|hills
Syracuse|NY|SYR|Armory Square|lakes
Hartford|CT|BDL|Front Street|metro
New Haven|CT|HVN|Chapel Street|harbor
Bridgeport|CT|BDR|Seaside Park|harbor
Providence|RI|PVD|Waterplace Park|harbor
Worcester|MA|ORH|Canal District|hills
Springfield|MA|BDL|Court Square|hills
Portland|ME|PWM|Old Port|harbor
Burlington|VT|BTV|Church Street|lakes
Manchester|NH|MHT|Millyard|hills
Fort Lauderdale|FL|FLL|Las Olas|coast
St. Petersburg|FL|PIE|The Pier|coast
West Palm Beach|FL|PBI|Clematis Street|coast
Cape Coral|FL|RSW|Cape Harbour|coast
Fort Myers|FL|RSW|River District|coast
Tallahassee|FL|TLH|CollegeTown|south
Sarasota|FL|SRQ|Bayfront|coast
Pensacola|FL|PNS|Palafox Street|coast
Spokane|WA|GEG|Riverfront Park|hills
Tacoma|WA|SEA|Museum District|harbor
Eugene|OR|EUG|Fifth Street|hills
Boise|ID|BOI|Basque Block|hills
Salt Lake City|UT|SLC|Gateway|hills
Colorado Springs|CO|COS|Tejon Street|hills
Aurora|CO|DEN|Colfax Avenue|hills
Fort Collins|CO|FNL|Old Town|hills
Billings|MT|BIL|Montana Avenue|hills
Cheyenne|WY|CYS|Depot Plaza|hills
Fargo|ND|FAR|Broadway|metro
Sioux Falls|SD|FSD|Falls Park|hills
Anchorage|AK|ANC|Fourth Avenue|hills
Honolulu|HI|HNL|Waikiki|coast
San Juan|PR|SJU|Old San Juan|harbor
North Las Vegas|NV|LAS|City Hall Plaza|desert
Port St. Lucie|FL|PBI|Riverwalk|coast
Garland|TX|DFW|Downtown Square|metro
Frisco|TX|DFW|Rail District|south
McKinney|TX|DFW|Historic Square|south
New York|NY|NYC|34th Street|metro`;

// Rotating fictional calls. Preserve established case identifiers in future updates.
export const cities=rows.split('\n').map((line,i)=>{
 const [name,state,code,district,zone]=line.split('|');
 return Object.freeze({id:100+i,key:state+'-'+name.toLowerCase().replace(/[^a-z]+/g,'-'),name,state,code,district,zone,county:district,local:code==='NYC'});
});
const registry=new Map(cities.map(p=>[p.key,p]));
export const cityByKey=key=>registry.get(key);
const reports=[
 ['Last delivery','An armed robber is beating a delivery driver for refusing to give up a parcel.'],
 ['The night shift','A hospital worker spotted a getaway car. An armed attacker is beating the witness.'],
 ['Fare dispute','An armed passenger is assaulting a cab driver and demanding the day’s fares.'],
 ['Closing time','An armed extortionist is beating a shopkeeper who refused to pay.'],
 ['The wrong bag','A courier took the wrong satchel. An armed thief is attacking the courier.'],
 ['The photograph','A photographer caught a theft on camera. An armed suspect is trying to take the camera.'],
 ['Double booked','An armed ticket seller is attacking a concertgoer who spotted a fake.'],
 ['Morning edition','A reporter investigating stolen goods is under attack. The suspect is armed.']
];
const aliases=['Signal','Rivet','Lockbox','Relay','Sparks','Switchback','Nightfall','Horizon','Diesel','Bluejay','Slate','Crosswind','Rook','Eastwood','Waypoint','Quarry'];
export function caseFor(key,count=0){
 const p=cityByKey(key);if(!p)return null;
 const i=p.id-100,n=(i+count)%reports.length,boss=(i+count)%3===2;
 const [title,brief]=reports[n],rival=aliases[(i*7+count*3)%aliases.length]+' '+String(i+1).padStart(3,'0');
 return {id:key,type:'bounty',us:true,place:p,town:p.name,client:p.name+' Police',index:count,rival,boss,
  title:key==='MD-baltimore'&&!count?'Harbor watch':title,brief,
  reward:45000+((i*7+count*3)%15)*2500+(boss?15000:0),x:[.15,-1.4,1.45,-.3][n%4],z:[-6,-8,-7,-4][n%4]};
}
