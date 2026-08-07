import { App, Plugin, TFile, Workspace } from "obsidian";
import { StorageManager } from "./storage";
import OpenLensPlugin from "../../main";
import { AnalyticsStore } from "./AnalyticsStore";

export class Tracker {


	private workspace: Workspace;

	private storage: StorageManager;

    private currentFile:TFile|null=null;

	private startTime:number=0;

    private plugin: OpenLensPlugin;

    app!:App;

    


	constructor(
		plugin: OpenLensPlugin,
		storage: StorageManager
	){

		this.workspace = plugin.app.workspace;

		this.storage = storage;

        this.plugin = plugin;

	}



	start(){


		this.workspace.on(
			"file-open",
			async(file)=>{


				await this.switchFile(file);


			}
		);



		console.log(
			"Tracker started"
		);


	}



	async switchFile(file:TFile|null){


		// 保存上一个文件阅读时间

		await this.saveCurrentTime();



		if(
			file &&
			file.extension==="md"
		){


			await this.openFile(file);


		}



	}



	async openFile(file:TFile){


		const data=
			this.storage.getData();



		const path=file.path;



		if(!data.notes[path]){


			data.notes[path]={

				path,

				openCount:0,

				totalActiveTime:0,

				lastOpened:Date.now(),

				created:Date.now()

			};


		}



		data.notes[path].openCount++;

		data.notes[path].lastOpened=
			Date.now();



		this.currentFile=file;

		this.startTime=Date.now();



		await this.storage.save();


		console.log(
			"Tracking",
			path
		);


	}

private async updateReviewData(
path:string,
duration:number
){


const data =
this.storage.getData();



const note =
data.notes[path];



if(!note){

return;

}



// 小于5分钟不算学习

if(duration < 300){

return;

}



// 最大有效时间60分钟

const effectiveTime =
Math.min(
duration,
3600
);



const reviewGain =
Math.min(
effectiveTime / 600,
1
);



note.reviewCount =
(note.reviewCount ?? 0)
+
1;



note.lastReviewed =
Date.now();



note.memoryStrength =
(note.memoryStrength ?? 0)
+
reviewGain * 10;



await this.storage.save();


}

	async saveCurrentTime(){


		if(
			!this.currentFile ||
			this.startTime===0
		){

			return;

		}



		const duration=
			Math.floor(
				(Date.now()-this.startTime)
				/1000
			);
        const minutes =
        duration / 60;


		const data=
			this.storage.getData();



		const path=
			this.currentFile.path;



		if(data.notes[path]){


			data.notes[path]
			.totalActiveTime += duration;

if(
minutes >=5
){


const note =
data.notes[path];



note.reviewCount =
(note.reviewCount ?? 0)+1;



note.lastReviewed =
Date.now();



note.memoryStrength =
this.calculateMemoryStrength(
note
);


}

            await this.updateReviewData(path, duration );

			await this.storage.save();


		}



		this.startTime=Date.now();


	}
async cleanUnusedFiles(){

const activity =
this.plugin.settings.activityData;


if(!activity)
return;



const files =
new Set(
this.plugin.app.vault
.getMarkdownFiles()
.map(
file=>file.path
)
);



Object.keys(activity)
.forEach(
(path)=>{


if(
!files.has(path)
){

delete activity[path];

}


});


await this.plugin.saveSettings();


}

private calculateMemoryStrength(
note:any
){


return Math.min(

100,


(note.openCount ?? 0)
*
2

+

(note.reviewCount ?? 0)
*
10

+

(
note.totalActiveTime
/
3600
)

);

}
}