import { Plugin } from "obsidian";
import { Notice, MarkdownView } from "obsidian";
console.log("MAIN TS VERSION TEST");
import { StorageManager } from "./src/modules/storage";
import { Tracker } from "./src/modules/tracker";
import { AnalyticsSettings } from "./src/types/index";
import { AnalyticsSettingTab } from "./src/modules/settings";
import { AnalyticsManager } from "./src/modules/AnalyticsManager";
import { ANALYTICS_VIEW, AnalyticsView} from "./views/AnalyticsView";	
import {OpenLensRenderer} from "./OpenLensRenderer";
import {ScopeResolver}from "./ScopeResolver";
import {ActivityHeatmapModal} from "./src/ActivityHeatmapModal";
import { AnalyticsData } from "./src/modules/analytics";
import { ActivityHeatmap } from "./src/components/ActivityHeatmap";
import { AnalyticsStore } from './src/modules/AnalyticsStore';
import {ForgettingReminderModal} from "./src/ForgettingReminderModal";


export default class OpenLensPlugin extends Plugin {


	storage!: StorageManager;
	tracker!: Tracker;
	settings!: AnalyticsSettings;
	analytics!: AnalyticsManager;
	scopeResolver!:ScopeResolver;
	analyticsStore!:AnalyticsStore;
	async saveSettings(){

	await this.saveData(
		this.settings
	);

}
    

	async onload(){
		
		this.settings = Object.assign(
	{
		trackingEnabled:true,

		trackedFolders:[],

		trackReadingTime:true,
		
		analyticsScope:"vault",

        analyticsPaths:[]
	},

	await this.loadData()
);


        this.scopeResolver =
new ScopeResolver(
this.app
);

new OpenLensRenderer(this)
.register();

this.addCommand({

id:"insert-activity-heatmap",

name:"Insert Activity Heatmap",

callback:()=>{

console.log(
"INSERT HEATMAP COMMAND RUN"
);


new ActivityHeatmapModal(
this
)
.open();

}

});

this.addCommand({

id:"insert-forgetting-reminder",

name:"Insert Forgetting Reminder",


callback:()=>{


new ForgettingReminderModal(
this
)
.open();


}


});


		console.log(
			"Open Lens loaded"
		);



		this.storage = new StorageManager(this);

		await this.storage.load();

		this.analyticsStore =
new AnalyticsStore(this, this.storage);


await this.analyticsStore.load();

		this.tracker =
			new Tracker(
				this,
				this.storage
			);
			await this.tracker.cleanUnusedFiles();
		
		this.tracker.start();

		this.addSettingTab(
	new AnalyticsSettingTab(
		this.app,
		this
	)
);
        this.analytics =
new AnalyticsManager(
this.app.vault,
this
);
    
    this.registerView(

ANALYTICS_VIEW,

(leaf)=>
new AnalyticsView(
leaf,
this
)

);
    this.addCommand({

id:"open-analytics",

name:"Open Analytics Dashboard",

callback:async()=>{


const leaf =
this.app.workspace
.getLeaf(true);



await leaf.setViewState({

type:ANALYTICS_VIEW,

active:true

});


}

});
    this.addCommand({

id:"refresh-analytics",

name:"Refresh Analytics Data",

callback:async()=>{

await this.analytics.refresh();

this.analyticsStore =
this.analyticsStore ??
new AnalyticsStore(
this,
this.storage
);
await this.analyticsStore.load();

this.app.workspace
.getLeavesOfType("markdown")
.forEach(
(leaf)=>{
    
    const view:any = leaf.view;

    if(view.previewMode){

        view.previewMode.rerender(true);

    }

}
);

new Notice(
"Analytics updated"
);


}

});
   


        console.log(
			"Storage initialized"
		);    

		


	}



	onunload(){

		console.log(
			"Open Lens unloaded"
		);

	}


}

