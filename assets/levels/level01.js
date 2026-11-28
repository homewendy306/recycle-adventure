export default {
  id: 1,
  name: '中正堂危機',
  categories: ['paper','general'],
  weapons: ['newspaper','tissue'],
  map: {
    width: 2540,
    groundY: 570,
    platforms: [
      {x:380,y:410,width:230},
      {x:920,y:420,width:220},
      {x:1450,y:400,width:230},
      {x:1950,y:430,width:220}
    ]
  },
  monsters: [
    {type:'newspaper',x:500,platform:0},
    {type:'cardboard',x:720,platform:-1},
    {type:'tissue',x:980,platform:1},
    {type:'wrapper',x:1260,platform:-1},
    {type:'newspaper',x:1540,platform:2},
    {type:'cardboard',x:2050,platform:3}
  ],
  heals:[{x:620,amount:25},{x:1320,amount:25},{x:1850,amount:25}],
  chests:[
    {x:860,questionIds:['q_newspaper','q_cardboard','q_exam','q_notebook','q_tissue','q_wrapper']},
    {x:1700,questionIds:['q_newspaper','q_cardboard','q_exam','q_notebook','q_tissue','q_wrapper']}
  ],
  boss:{type:'boss01',hp:200,speed:45,attackInterval:1.5,entryHeal:40,
    phases:['newspaper','tissue'],ultimateThreshold:0.2,
    attacks:{
      normal:{damage:8,range:115,height:65,windup:0.65,recovery:0.75,effectDuration:0.45},
      skill:{damage:12,range:220,height:95,windup:1.0,recovery:1.0,effectDuration:0.7},
      ultimate:{damage:18,range:290,height:85,windup:1.65,recovery:1.25,effectDuration:1.0}
    }
  },
  sorting:{count:6,pool:['newspaper','cardboard','exam','notebook','tissue','wrapper']},
  background:'assets/img/backgrounds/cyvs-zhongzheng-anime.jpg',
  bossBackground:'assets/img/backgrounds/cyvs-zhongzheng-boss-anime.jpg',
  monsterDefaults:{hp:58,damage:6,speed:44,patrolRange:75,spacing:76}
};
