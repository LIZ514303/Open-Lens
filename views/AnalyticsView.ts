import {
WorkspaceLeaf,
ItemView
} from "obsidian";

import OpenLensPlugin 
from "../main";


export const ANALYTICS_VIEW =
"open-lens-analytics";


export class AnalyticsView 
extends ItemView {


plugin:OpenLensPlugin;


constructor(
leaf:WorkspaceLeaf,
plugin:OpenLensPlugin
){

super(leaf);

this.plugin=plugin;

}



getViewType(){

return ANALYTICS_VIEW;

}



getDisplayText(){

return "Analytics";

}



async onOpen(){


const container =
this.containerEl.children[1];


container.empty();


container.createEl(
"h2",
{
text:"📊 Open Lens Analytics"
}
);



const data =
await this.plugin.analytics.collect();



const card =
container.createDiv(
"analytics-card"
);



card.createEl(
"p",
{
text:
`📚 Knowledge: ${data.knowledgeCount}`
}
);


card.createEl(
"p",
{
text:
`📄 Files: ${data.totalFiles}`
}
);



card.createEl(
"p",
{
text:
`🔥 Updated this week: ${data.recentUpdates}`
}
);



container.createEl(
"h3",
{
text:"🧠 Mastery"
}
);



Object.entries(
data.mastery
)
.forEach(
([level,count])=>{


container.createEl(
"p",
{
text:
`${level}: ${count}`
}
);


});


}



}