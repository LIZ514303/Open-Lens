import { KnowledgeActivity } from "../modules/analytics";

import {
TFile, Notice
} from "obsidian";

import OpenLensPlugin
from "../../main";

import {
AnalyticsStore
}
from "../modules/AnalyticsStore";

import {AnalyticsManager} from "../modules/AnalyticsManager";

import { ActivityHeatmapModal } from "../ActivityHeatmapModal";
export class ActivityHeatmap {

    plugin!:OpenLensPlugin;
    private store!:AnalyticsStore;
    private container!:HTMLElement;
  
    private limit:number=10;
    private options:any;
    private ctx:any;
    private currentData:KnowledgeActivity[]=[];
    private sourcePath:string;
    private blockId:string;
    private currentOptions:any={};

    private analyticsManager!:AnalyticsManager;

    private parse(
source:string
){

}


constructor(
plugin:OpenLensPlugin,
store:AnalyticsStore,
analyticsManager:AnalyticsManager,
sourcePath:string="",
blockId:string=""
){

    console.log(
"CONSTRUCTOR ARGUMENT:",
JSON.stringify(sourcePath)
);

this.plugin=plugin;
this.store=store;
this.analyticsManager=analyticsManager;
this.sourcePath = sourcePath;
this.blockId = blockId;

console.log(
"HEATMAP SOURCE RECEIVED",
sourcePath
);

}


render(
    
container:HTMLElement,
data:KnowledgeActivity[],
options:any,


)



{
    this.currentOptions = {
    ...options
};

    try{
this.container = container;

this.currentData = data;


this.options = {
    ...this.options,
    ...options
};




container.empty();

container.style.setProperty(
"--openlens-bg",
options.background
);


container.style.setProperty(
"--openlens-card",
options.cardColor
);


container.style.setProperty(
"--openlens-bar",
options.barColor
);




const wrapper =
container.createDiv(
{
cls:"openlens-heatmap"
}
);



// header

const header =
wrapper.createDiv(
{
cls:"openlens-heatmap-header"
}
);



header.createEl(
"h3",
{
text:"🔥 Knowledge Activity"
}
);



const setting =
header.createEl(
"button",
{
text:"⚙"
}
);


setting.addEventListener(
"click",
()=>{


new ActivityHeatmapModal(
this.plugin,
this.currentOptions,
async(newOptions:any)=>{

    console.log(
"NEW OPTIONS",
newOptions
);

await this.updateMarkdownBlock(
    newOptions
);

const files =
newOptions.scope==="vault"

?
this.plugin.app.vault.getMarkdownFiles()

:

this.plugin.app.vault
.getMarkdownFiles()
.filter(
file=>
file.path.startsWith(
newOptions.scope
)
);



const newData =
await this.plugin.analytics.getActivity(
files
);




},
this.sourcePath
)
.open();

}
);





const notes =
[...data]
.sort(
(a,b)=>{

    if(
b.score!==a.score
){

return b.score-a.score;

}


return (
b.lastModified
-
a.lastModified
);


})
.slice(
0,
options.limit ?? 10
);


if(notes.length===0){

container.createEl(
"p",
{
text:
"No activity data yet."
}
);


return;

}





notes.forEach(
(note)=>{


const item =
container.createDiv(
"openlens-activity-card"
);

item.setAttribute(
"title",
`
打开次数: ${note.openCount}

编辑次数: ${note.editCount}

阅读时间:
${Math.round(
note.stayTime / 60000
)}
分钟

Score:
${Math.round(note.score)}
`
);

item.addEventListener(
"click",
(e)=>{


if(e.ctrlKey){

this.plugin.app.workspace
.openLinkText(
note.path,
"",
false
);

return;

}


new Notice(
`
${note.title}

打开:
${note.openCount}

编辑:
${note.editCount}

阅读:
${Math.round(note.stayTime/60000)}
分钟

Score:
${Math.round(note.score)}
`
);



}
);


const name =
item.createDiv(
"openlens-note-name"
);


name.setText(
note.title
);



const barWrapper =
item.createDiv(
"openlens-bar-wrapper"
);



const bar =
barWrapper.createDiv(
"openlens-bar"
);



/**
 * 长度：
 * 根据打开次数
 */
const maxScore =
Math.max(
...data.map(
n=>n.score
),
1
);
const width =
(note.score/maxScore)*100;

bar.style.width =
`${width}%`;



/**
 * 深浅：
 * 编辑次数 + 停留时间
 */
const stayScore =
Math.min(
note.stayTime /
3600000,
10
);



const intensity =
Math.min(
(
note.editCount*0.6
+
stayScore*0.4
)
/10,
1
);



bar.style.opacity =
String(
0.25+
intensity*0.75
);



const score =
item.createDiv(
"openlens-score"
);


score.setText(
`${Math.round(note.score)}`
);



}


);


}

catch(error){

console.error(
"OpenLens Heatmap Render Error:",
error
);

container.createEl(
"p",
{
text:"Heatmap render failed. Check console."
}
);

}

}

async updateBlock(options:any){

const abstractFile =
this.plugin.app.vault
.getAbstractFileByPath(
this.sourcePath
);


if(!(abstractFile instanceof TFile)){

return;

}


let content =
await this.plugin.app.vault.read(
abstractFile
);



const blockRegex =
/```open-lens[\s\S]*?```/;

const newBlock =
`
\`\`\`open-lens
type:activity
scope:${options.scope}
limit:${options.limit}
background:${options.background}
cardColor:${options.cardColor}
barColor:${options.barColor}
\`\`\`
`;



content =
content.replace(
blockRegex,
newBlock.trim()
);



await this.plugin.app.vault.modify(
abstractFile,
content
);

}


async updateMarkdownBlock(
newOptions:any
){

if(!this.sourcePath){
console.warn(
"No source path"
);
return;
}


const file =
this.plugin.app.vault.getAbstractFileByPath(
this.sourcePath
);


if(!(file instanceof TFile)){
console.warn(
"Not a markdown file"
);
return;
}


let content =
await this.plugin.app.vault.read(file);



const blockRegex =
new RegExp(
"```open-lens\\s*type:activity\\s*id:"
+
this.blockId
+
"[\\s\\S]*?```"
);



const newBlock =
`
\`\`\`open-lens
type:activity
id:${this.blockId}
scope:${newOptions.scope}
limit:${newOptions.limit}
background:${newOptions.background}
cardColor:${newOptions.cardColor}
barColor:${newOptions.barColor}
\`\`\`
`;



content =
content.replace(
blockRegex,
newBlock.trim()
);



await this.plugin.app.vault.modify(
file,
content
);


console.log(
"HEATMAP BLOCK UPDATED"
);


}

}