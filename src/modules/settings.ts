import { App, PluginSettingTab, Setting } from "obsidian";
import OpenLensPlugin from "../../main"

export class AnalyticsSettingTab extends PluginSettingTab {


	plugin!:OpenLensPlugin;
    
    analyticsScope!:
    "vault" | "custom";


    analyticsPaths!:string[];



	constructor(
		app:App,
		plugin:OpenLensPlugin
	){

		super(app,plugin);

		this.plugin=plugin;

	}



	display(){


		const {containerEl}=this;


		containerEl.empty();


        new Setting(containerEl)
.setName("Analytics Scope")
.setDesc(
"Choose which files are included in knowledge activity analysis."
);

        new Setting(containerEl)
.setName("Scope Type")
.addDropdown(
dropdown=>{


dropdown
.addOption(
"vault",
"Entire Vault"
)

.addOption(
"custom",
"Custom Paths"
)

.setValue(
this.analyticsScope
)


.onChange(
async(value)=>{


this.analyticsScope =
value as "vault" | "custom";


await this.plugin.saveSettings();


this.display();


}
);


}
);
    if(
this.analyticsScope==="custom"
){

new Setting(containerEl)
.setName("Analytics Paths")
.setDesc(
"Enter relative paths separated by commas."
)

.addTextArea(
text=>{


text
.setPlaceholder(
"01 Knowledge\n02 Projects/demo.md"
)

.setValue(
this.analyticsPaths.join("\n")
)


.onChange(
async(value)=>{


this.analyticsPaths =
value
.split("\n")
.map(
p=>p.trim()
)
.filter(
p=>p.length>0
);


await this.plugin.saveSettings();


}
);


}
);

}
		containerEl.createEl(
			"h2",
			{
				text:"Knowledge Analytics Settings"
			}
		);



		new Setting(containerEl)

		.setName(
			"Enable Tracking"
		)

		.setDesc(
			"Track note activity"
		)

		.addToggle(toggle=>

			toggle

			.setValue(
				this.plugin.settings.trackingEnabled
			)

			.onChange(async(value)=>{


				this.plugin.settings.trackingEnabled=value;


				await this.plugin.saveSettings();


			})

		);



		new Setting(containerEl)

		.setName(
			"Track Reading Time"
		)

		.setDesc(
			"Measure active reading duration"
		)

		.addToggle(toggle=>

			toggle

			.setValue(
				this.plugin.settings.trackReadingTime
			)

			.onChange(async(value)=>{


				this.plugin.settings.trackReadingTime=value;


				await this.plugin.saveSettings();


			})

		);


	}

}

export type AnalyticsScope =
    "vault"
    |
    "custom";


export interface OpenLensSettings {


    analyticsScope:AnalyticsScope;


    analyticsPaths:string[];


}