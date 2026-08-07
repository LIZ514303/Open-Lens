import {
    Notice,
    TFile
}
from "obsidian";


import OpenLensPlugin
from "../../main";


import {
    ForgettingItem
}
from "../modules/ForgettingCalculator";


import {
    ForgettingReminderModal
}
from "../ForgettingReminderModal";



export class ForgettingReminder {


    plugin!:OpenLensPlugin;


    private container!:HTMLElement;


    private currentData:
    ForgettingItem[]=[];


    private currentOptions:any={};


    private sourcePath:string;

    private blockId:string;



    constructor(

        plugin:OpenLensPlugin,

        store:any,

        analyticsManager:any,

        sourcePath:string="",

        blockId:string=""

    ){


        this.plugin=plugin;


        this.sourcePath =
        sourcePath;

        this.blockId = blockId;


    }



    render(
container:HTMLElement,
data:ForgettingItem[],
options:any
){
this.container = container;

this.currentData = data;

this.currentOptions = {
    ...options
};

container.empty();


container.style.setProperty(
"--openlens-bg",
options.background
);


container.style.setProperty(
"--openlens-item",
options.cardColor
);



const wrapper =
container.createDiv(
{
cls:"openlens-forgetting"
}
);



const header =
wrapper.createDiv(
{
cls:"openlens-forgetting-header"
}
);


const title =
header.createEl(
"h3",
{
text:"🧠 Forgetting Reminder"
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


new ForgettingReminderModal(

this.plugin,

this.currentOptions,

async(newOptions:any)=>{


await this.updateMarkdownBlock(
newOptions
);


},

this.sourcePath,

this.blockId

)

.open();


}

);


const notes =
[...data]

.sort(
(a,b)=>
b.forgettingScore
-
a.forgettingScore
)

.slice(
0,
options.limit ?? 10
);



if(notes.length===0){


wrapper.createEl(
"p",
{
text:"No forgetting data yet."
}
);


return;

}

const mode =
options.displayMode
??
"fill";


const grid =
wrapper.createDiv(
{
cls:
`openlens-forgetting-grid ${mode}`
}
);

notes.forEach(
(note)=>{


const item =
grid.createDiv(
{
cls:
`openlens-forgetting-item ${mode}`
}
);





/*
*
* 文件名
*
*/

const title =
item.createDiv(
{
cls:
"openlens-forgetting-title"
}
);


title.setText(
note.title
);



title.addEventListener(
"click",
(e)=>{


e.stopPropagation();


this.plugin.app.workspace
.openLinkText(
note.path,
"",
false
);


}
);






/*
*
* 遗忘指标
*
*/


const score =
item.createDiv(
{
cls:
"openlens-forgetting-score"
}
);


score.setText(
String(
note.forgettingScore
)
);



score.addEventListener(
"click",
(e)=>{


e.stopPropagation();



new Notice(
`
${note.title}


Forgetting Risk:
${note.forgettingScore}


Last Review:
${
new Date(
note.lastReviewed
)
.toLocaleDateString()
}


Open Count:
${note.openCount}


Reading Time:
${Math.round(
note.stayTime/60
)}
 minutes
`
);


}

);






/*
*
* 风险圆点
*
*/


const dot =
item.createDiv(
{
cls:
"openlens-risk-dot"
}
);



dot.style.background =
this.getRiskColor(
note.forgettingScore,
options
);



}

);



}

async updateMarkdownBlock(
newOptions:any
){
console.log(
"FORGETTING UPDATE",
this.sourcePath
);

if(!this.sourcePath){

console.warn(
"No source path"
);

return;

}

const file =
this.plugin.app.vault
.getAbstractFileByPath(
this.sourcePath
);


if(!(file instanceof TFile)){


console.warn(
"Invalid markdown file"
);

return;

}

let content =
await this.plugin.app.vault.read(
file
);



const blockRegex =
new RegExp(
"```open-lens\\s*type:forgetting\\s*id:"
+
this.blockId
+
"[\\s\\S]*?```"
);


const newBlock =
`
\`\`\`open-lens
type:forgetting
id:${this.blockId}
scope:${newOptions.scope}
limit:${newOptions.limit}
displayMode:${newOptions.displayMode}
background:${newOptions.background}
cardColor:${newOptions.cardColor}
lowRiskColor:${newOptions.lowRiskColor}
mediumRiskColor:${newOptions.mediumRiskColor}
highRiskColor:${newOptions.highRiskColor}
\`\`\`
`;

const updatedContent =
content.replace(
blockRegex,
newBlock.trim()
);


console.log(
"BLOCK UPDATE RESULT",
updatedContent !== content
);


content = updatedContent;
await this.plugin.app.vault.modify(
file,
content
);


console.log(
"FORGETTING BLOCK UPDATED"
);


}

private getRiskColor(
score:number,
options:any
){


if(score<30){

return (
options.lowRiskColor
??
"#4ade80"
);

}


if(score<70){

return (
options.mediumRiskColor
??
"#facc15"
);

}


return (
options.highRiskColor
??
"#ef4444"
);


}
}