const get=id=>document.getElementById(id);
const dialog=get('coverDialog');
const artwork=[
 ['cover.webp','Illustrated cover','Lance, Samson and the 504 under the Nairobi sunset, with the Malten Global credit'],
 ['box.webp','Square cover','Lance Spearman and the gold 504 on a square digital cover'],
 ['title.jpg','Widescreen art','The Courier Conspiracy, with the Nairobi skyline and Lance in the foreground']
];
let selected=0;
function show(index){
 selected=(index+artwork.length)%artwork.length;
 const [file,title,description]=artwork[selected];
 get('art').src=file;
 get('art').alt=description;
 get('artName').textContent=title;
 get('artCount').textContent='0'+(selected+1)+' / 0'+artwork.length;
}
get('seeCover').onclick=()=>{show(0);dialog.showModal();get('closeCover').focus();};
get('closeCover').onclick=()=>dialog.close();
get('previous').onclick=()=>show(selected-1);
get('next').onclick=()=>show(selected+1);
dialog.onkeydown=e=>{
 if(e.key==='ArrowLeft')show(selected-1);
 if(e.key==='ArrowRight')show(selected+1);
};
dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
