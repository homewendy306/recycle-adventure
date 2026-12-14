// Pin coordinates use the original school plan's projection and the SVG viewBox.
export const CAMPUS_LOCATIONS=[
  {id:7,name:'操場',x:380,y:229},
  {id:6,name:'司令台',x:461,y:382},
  {id:8,name:'群力樓',x:849,y:242},
  {id:9,name:'自強樓',x:1314,y:223},
  {id:2,name:'弘道樓',x:880,y:555},
  {id:10,name:'活動中心',x:1830,y:507},
  {id:5,name:'崇德樓',x:516,y:692},
  {id:4,name:'進思樓',x:1074,y:804},
  {id:3,name:'游泳池',x:297,y:904},
  {id:1,name:'中正堂',x:546,y:932}
];

export function campusPosition({x,y}){
  return `--map-x:${x/2048*100}%;--map-y:${(y-90)/1010*100}%`;
}
