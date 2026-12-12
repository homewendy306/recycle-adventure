export default {
  id:3,name:'游泳池危機',categories:['metal','general'],weapons:['can','lamp'],
  map:{width:4240,groundY:570,theme:'pool',panorama:'assets/img/backgrounds/cyvs-pool-panorama.jpg',platforms:[{x:460,y:435,width:340},{x:1510,y:415,width:340},{x:2510,y:425,width:350},{x:3490,y:400,width:350}]},
  monsters:[{type:'can',x:600,platform:0},{type:'mirror',x:1120,platform:-1},{type:'tin',x:1670,platform:1},{type:'teaFoil',x:2220,platform:-1},{type:'foodCan',x:2670,platform:2},{type:'plasticFilm',x:3640,platform:3}],
  chests:[{x:1350,questionIds:['q_can','q_tin','q_mirror','q_lamp']},{x:3050,questionIds:['q_foodCan','q_teaFoil','q_plasticFilm','q_lamp']}],
  boss:{type:'boss03',hp:500,speed:52,attackInterval:1.35,phases:['can','mirror'],ultimateThreshold:.2,
    attacks:{normal:{name:'鋁罐碎擊',damage:10,range:128,height:68,windup:.68,recovery:.72,effectDuration:.45},skill:{name:'鏡裂迴掃',damage:15,range:255,height:98,windup:1.02,recovery:.96,effectDuration:.7},ultimate:{name:'封膜污染巨浪',damage:22,range:332,height:92,windup:1.7,recovery:1.24,effectDuration:1}}},
  sorting:{count:6,pool:['can','tin','foodCan','mirror','teaFoil','plasticFilm']},
  background:'assets/img/backgrounds/cyvs-pool-anime.jpg',bossBackground:'assets/img/backgrounds/cyvs-pool-boss-anime.jpg',
  monsterDefaults:{hp:80,damage:8,speed:50,patrolRange:82,spacing:84}
};
