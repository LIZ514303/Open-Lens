import {
ActivityHeatmap
}
from "./src/components/ActivityHeatmap";

import {
MarkdownPostProcessorContext
}
from "obsidian";

import {
ForgettingReminder
}
from "./src/components/ForgettingReminder";



export class OpenLensRenderer{


plugin:any;


constructor(plugin:any){

this.plugin=plugin;

}



private parse(
source:string
){

const config:any={};


source
.split("\n")
.forEach(
(line:string)=>{


const [
key,
value
]=
line
.split(":")
.map(
x=>x.trim()
);


if(key && value){

config[key]=value;

}


});


return config;

}



register(){


this.plugin.registerMarkdownCodeBlockProcessor(

"open-lens",

async(
source:string,
el:HTMLElement,
ctx:MarkdownPostProcessorContext
)=>{
console.log(
"BLOCK SOURCE PATH",
ctx.sourcePath
);

const config =
this.parse(source);
console.log(
"OPEN LENS RAW CONFIG",
source
);


console.log(
"OPEN LENS PARSED CONFIG",
config
);


if(
config.type==="activity"
){


const files =
this.plugin.scopeResolver.resolve(
    config.scope ?? "vault"
);


const data =
await this.plugin.analytics
.getActivity(
files
);



const options = {


scope:
config.scope ?? "vault",

limit:Number(config.limit ?? 10),

background:
config.background ?? "#202020",

cardColor:
config.cardColor ?? "#2a2a2a",

barColor:
config.barColor ?? "#dc81cf",


};


console.log(
"OPEN LENS FINAL OPTIONS",
options
);

console.log(
"PASSING SOURCE PATH",
ctx.sourcePath
);
new ActivityHeatmap(

this.plugin,

this.plugin.analyticsStore,

this.plugin.analyticsManager,

ctx.sourcePath

)

.render(
el,
data,
options
);



}

if(
config.type==="forgetting"
){

const files =
this.plugin.scopeResolver.resolve(
    config.scope ?? "vault"
);



const data =
await this.plugin.analytics
.getForgettingData(
files
);



const options = {


scope:
config.scope ?? "vault",


limit:
Number(
config.limit ?? 10
),

displayMode:
config.displayMode ?? "fill",

background:
config.background
??
"#202020",


cardColor:
config.cardColor
??
"#2a2a2a",


lowRiskColor:
config.lowRiskColor ?? "#4ade80",



mediumRiskColor:
config.mediumRiskColor ?? "#facc15",



highRiskColor:
config.highRiskColor ?? "#ef4444"


};



new ForgettingReminder(

this.plugin,

this.plugin.analyticsStore,

this.plugin.analyticsManager,

ctx.sourcePath,

config.id

)

.render(

el,

data,

options

);


}

}

);


}


}