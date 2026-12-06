export default {
  id: 1,
  name: '中正堂危機',
  categories: ['paper','general'],
  weapons: ['newspaper','receipt'],
  map: {
    width:3840,
    groundY: 570,
    panorama: 'assets/img/backgrounds/cyvs-zhongzheng-panorama.jpg',
    platforms: [
      {x:400,y:410,width:360},
      {x:1470,y:420,width:360},
      {x:2370,y:400,width:360},
      {x:3220,y:430,width:360}
    ]
  },
  monsters: [
    {type:'newspaper',x:550,platform:0},
    {type:'cardboard',x:1040,platform:-1},
    {type:'tissue',x:1650,platform:1},
    {type:'wrapper',x:2100,platform:-1},
    {type:'newspaper',x:2520,platform:2},
    {type:'cardboard',x:3450,platform:3}
  ],
  heals:[{x:850,amount:25},{x:2050,amount:25},{x:3000,amount:25}],
  chests:[
    {x:1250,questionIds:['q_newspaper','q_cardboard','q_exam','q_notebook','q_tissue','q_wrapper']},
    {x:2800,questionIds:['q_newspaper','q_cardboard','q_exam','q_notebook','q_tissue','q_wrapper']}
  ],
  boss:{type:'boss01',hp:200,speed:45,attackInterval:1.5,entryHeal:40,
    phases:['newspaper','tissue'],ultimateThreshold:0.2,
    attacks:{
      normal:{damage:8,range:115,height:65,windup:0.65,recovery:0.75,effectDuration:0.45},
      skill:{damage:12,range:220,height:95,windup:1.0,recovery:1.0,effectDuration:0.7},
      ultimate:{damage:18,range:290,height:85,windup:1.65,recovery:1.25,effectDuration:1.0}
    }
  },
  sorting:{count:6,pool:['newspaper','cardboard','exam','receipt','tissue','wrapper']},
  background:'assets/img/backgrounds/cyvs-zhongzheng-anime.jpg',
  bossBackground:'assets/img/backgrounds/cyvs-zhongzheng-boss-anime.jpg',
  monsterDefaults:{hp:58,damage:6,speed:44,patrolRange:75,spacing:76}
};
