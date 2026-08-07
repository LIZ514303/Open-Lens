export interface LensComponent {


id:string;


name:string;


description:string;


insertTemplate():string;


}

import {
ActivityHeatmapModal
}
from "./src/ActivityHeatmapModal";

export const COMPONENTS:LensComponent[]=[


{

id:"activity",

name:"Knowledge Activity Heatmap",

description:
"Display knowledge activity ranking",


insertTemplate(){

return (

`
\`\`\`open-lens
type: activity
scope: vault
limit:10
\`\`\`
`

);

}


}

];