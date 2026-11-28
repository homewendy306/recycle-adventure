export default {
  id:2, name:'弘道樓危機', categories:['plastic','general'], weapons:['bottle','straw'],
  map:{width:2820,groundY:570,platforms:[{x:360,y:425,width:250},{x:900,y:400,width:240},{x:1510,y:420,width:260},{x:2110,y:395,width:250}]},
  monsters:[{type:'bottle',x:470,platform:0},{type:'straw',x:730,platform:-1},{type:'shampoo',x:1010,platform:1},{type:'wrapper',x:1330,platform:-1},{type:'plasticCup',x:1620,platform:2},{type:'bottle',x:2220,platform:3}],
  heals:[{x:650,amount:25},{x:1400,amount:25},{x:2020,amount:30}],
  chests:[{x:820,questionIds:['q_bottle','q_bottle_clean','q_straw']},{x:1900,questionIds:['q_shampoo','q_plasticCup','q_wrapper','q_detergent']}],
  boss:{type:'boss02',hp:260,speed:48,attackInterval:1.45,entryHeal:45,phases:['bottle','straw'],ultimateThreshold:.2,
    attacks:{normal:{name:'瓶拳重擊',damage:9,range:125,height:65,windup:.68,recovery:.75,effectDuration:.45},skill:{name:'瓶蓋旋風',damage:14,range:245,height:95,windup:1.05,recovery:1,effectDuration:.7},ultimate:{name:'塑流風暴',damage:20,range:310,height:90,windup:1.7,recovery:1.25,effectDuration:1}}},
  sorting:{count:6,pool:['bottle','shampoo','detergent','plasticCup','straw','wrapper']},
  background:'assets/img/backgrounds/cyvs-hongdao-anime.jpg',bossBackground:'assets/img/backgrounds/cyvs-hongdao-boss-anime.jpg',
  monsterDefaults:{hp:72,damage:7,speed:49,patrolRange:78,spacing:80}
};
