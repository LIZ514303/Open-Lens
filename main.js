"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => OpenLensPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian7 = require("obsidian");
var import_obsidian8 = require("obsidian");

// src/modules/storage.ts
var StorageManager = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.data = {
      notes: {}
    };
  }
  async load() {
    const savedData = await this.plugin.loadData();
    if (savedData) {
      this.data = savedData;
      Object.values(
        this.data.notes
      ).forEach(
        (note) => {
          var _a, _b, _c;
          note.reviewCount = (_a = note.reviewCount) != null ? _a : 0;
          note.lastReviewed = (_b = note.lastReviewed) != null ? _b : 0;
          note.memoryStrength = (_c = note.memoryStrength) != null ? _c : 0;
        }
      );
      await this.save();
    } else {
      await this.save();
    }
  }
  async save() {
    console.log("Saving analytics data");
    await this.plugin.saveData(this.data);
  }
  getData() {
    return this.data;
  }
  async updateNote(path) {
    if (!this.data.notes[path]) {
      this.data.notes[path] = {
        path,
        openCount: 0,
        totalActiveTime: 0,
        lastOpened: Date.now(),
        created: Date.now(),
        reviewCount: 0,
        lastReviewed: 0,
        memoryStrength: 0
      };
    }
    await this.save();
  }
};

// src/modules/tracker.ts
var Tracker = class {
  constructor(plugin, storage) {
    this.currentFile = null;
    this.startTime = 0;
    this.workspace = plugin.app.workspace;
    this.storage = storage;
    this.plugin = plugin;
  }
  start() {
    this.workspace.on(
      "file-open",
      async (file) => {
        await this.switchFile(file);
      }
    );
    console.log(
      "Tracker started"
    );
  }
  async switchFile(file) {
    await this.saveCurrentTime();
    if (file && file.extension === "md") {
      await this.openFile(file);
    }
  }
  async openFile(file) {
    const data = this.storage.getData();
    const path = file.path;
    if (!data.notes[path]) {
      data.notes[path] = {
        path,
        openCount: 0,
        totalActiveTime: 0,
        lastOpened: Date.now(),
        created: Date.now()
      };
    }
    data.notes[path].openCount++;
    data.notes[path].lastOpened = Date.now();
    this.currentFile = file;
    this.startTime = Date.now();
    await this.storage.save();
    console.log(
      "Tracking",
      path
    );
  }
  async updateReviewData(path, duration) {
    var _a, _b;
    const data = this.storage.getData();
    const note = data.notes[path];
    if (!note) {
      return;
    }
    if (duration < 300) {
      return;
    }
    const effectiveTime = Math.min(
      duration,
      3600
    );
    const reviewGain = Math.min(
      effectiveTime / 600,
      1
    );
    note.reviewCount = ((_a = note.reviewCount) != null ? _a : 0) + 1;
    note.lastReviewed = Date.now();
    note.memoryStrength = ((_b = note.memoryStrength) != null ? _b : 0) + reviewGain * 10;
    await this.storage.save();
  }
  async saveCurrentTime() {
    var _a;
    if (!this.currentFile || this.startTime === 0) {
      return;
    }
    const duration = Math.floor(
      (Date.now() - this.startTime) / 1e3
    );
    const minutes = duration / 60;
    const data = this.storage.getData();
    const path = this.currentFile.path;
    if (data.notes[path]) {
      data.notes[path].totalActiveTime += duration;
      if (minutes >= 5) {
        const note = data.notes[path];
        note.reviewCount = ((_a = note.reviewCount) != null ? _a : 0) + 1;
        note.lastReviewed = Date.now();
        note.memoryStrength = this.calculateMemoryStrength(
          note
        );
      }
      await this.updateReviewData(path, duration);
      await this.storage.save();
    }
    this.startTime = Date.now();
  }
  async cleanUnusedFiles() {
    const activity = this.plugin.settings.activityData;
    if (!activity)
      return;
    const files = new Set(
      this.plugin.app.vault.getMarkdownFiles().map(
        (file) => file.path
      )
    );
    Object.keys(activity).forEach(
      (path) => {
        if (!files.has(path)) {
          delete activity[path];
        }
      }
    );
    await this.plugin.saveSettings();
  }
  calculateMemoryStrength(note) {
    var _a, _b;
    return Math.min(
      100,
      ((_a = note.openCount) != null ? _a : 0) * 2 + ((_b = note.reviewCount) != null ? _b : 0) * 10 + note.totalActiveTime / 3600
    );
  }
};

// src/modules/settings.ts
var import_obsidian = require("obsidian");
var AnalyticsSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName("Analytics Scope").setDesc(
      "Choose which files are included in knowledge activity analysis."
    );
    new import_obsidian.Setting(containerEl).setName("Scope Type").addDropdown(
      (dropdown) => {
        dropdown.addOption(
          "vault",
          "Entire Vault"
        ).addOption(
          "custom",
          "Custom Paths"
        ).setValue(
          this.analyticsScope
        ).onChange(
          async (value) => {
            this.analyticsScope = value;
            await this.plugin.saveSettings();
            this.display();
          }
        );
      }
    );
    if (this.analyticsScope === "custom") {
      new import_obsidian.Setting(containerEl).setName("Analytics Paths").setDesc(
        "Enter relative paths separated by commas."
      ).addTextArea(
        (text) => {
          text.setPlaceholder(
            "01 Knowledge\n02 Projects/demo.md"
          ).setValue(
            this.analyticsPaths.join("\n")
          ).onChange(
            async (value) => {
              this.analyticsPaths = value.split("\n").map(
                (p) => p.trim()
              ).filter(
                (p) => p.length > 0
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
        text: "Knowledge Analytics Settings"
      }
    );
    new import_obsidian.Setting(containerEl).setName(
      "Enable Tracking"
    ).setDesc(
      "Track note activity"
    ).addToggle(
      (toggle) => toggle.setValue(
        this.plugin.settings.trackingEnabled
      ).onChange(async (value) => {
        this.plugin.settings.trackingEnabled = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName(
      "Track Reading Time"
    ).setDesc(
      "Measure active reading duration"
    ).addToggle(
      (toggle) => toggle.setValue(
        this.plugin.settings.trackReadingTime
      ).onChange(async (value) => {
        this.plugin.settings.trackReadingTime = value;
        await this.plugin.saveSettings();
      })
    );
  }
};

// src/modules/ForgettingCalculator.ts
var ForgettingCalculator = class {
  /**
   *
   * 根据行为数据计算遗忘风险
   *
   */
  calculate(activities) {
    return activities.map(
      (activity) => {
        var _a, _b, _c, _d, _e;
        const now = Date.now();
        const lastReviewed = (_b = (_a = activity.lastReviewed) != null ? _a : activity.lastOpened) != null ? _b : activity.created;
        const daysSinceReview = Math.max(
          0,
          (now - lastReviewed) / 864e5
        );
        const openStrength = Math.min(
          activity.openCount * 0.2,
          5
        );
        const timeStrength = Math.min(
          activity.totalActiveTime / 3600 * 0.5,
          10
        );
        const reviewStrength = Math.min(
          ((_c = activity.reviewCount) != null ? _c : 0) * 2,
          20
        );
        const memoryStrength = Math.min(
          1 + openStrength + timeStrength + reviewStrength,
          30
        );
        const decayConstant = this.calculateDecayConstant(
          memoryStrength
        );
        const retention = Math.exp(
          -daysSinceReview / decayConstant
        );
        let forgettingScore = (1 - retention) * 100;
        if (daysSinceReview > 180) {
          forgettingScore += 10;
        }
        forgettingScore = Math.max(
          0,
          Math.min(
            100,
            forgettingScore
          )
        );
        return {
          title: (_d = activity.path.split("/").pop()) != null ? _d : activity.path,
          path: activity.path,
          forgettingScore: Math.round(
            forgettingScore
          ),
          lastReviewed,
          lastOpened: activity.lastOpened,
          openCount: activity.openCount,
          stayTime: activity.totalActiveTime,
          daysSinceReview: Number(
            daysSinceReview.toFixed(1)
          ),
          memoryStrength: Number(
            memoryStrength.toFixed(1)
          ),
          reviewCount: (_e = activity.reviewCount) != null ? _e : 0,
          mastery: 0
        };
      }
    ).sort(
      (a, b) => b.forgettingScore - a.forgettingScore
    );
  }
  /**
   *
   * 根据记忆强度计算遗忘速度
   *
   *
   * 基础:
   *
   * S=7天
   *
   * 强度越高越慢
   *
   */
  calculateDecayConstant(memoryStrength) {
    return Math.max(
      7,
      memoryStrength * 3
    );
  }
};

// src/modules/AnalyticsManager.ts
var AnalyticsManager = class {
  constructor(vault, plugin) {
    this.vault = vault;
    this.plugin = plugin;
    this.forgettingCalculator = new ForgettingCalculator();
  }
  getScopeFiles() {
    const vault = this.plugin.app.vault;
    if (this.plugin.settings.analyticsScope === "vault") {
      return vault.getMarkdownFiles();
    }
    const paths = this.plugin.settings.analyticsPaths;
    const files = vault.getMarkdownFiles();
    const matched = files.filter(
      (file) => {
        return paths.some(
          (path) => {
            return file.path === path || file.path.startsWith(
              path + "/"
            );
          }
        );
      }
    );
    return matched;
  }
  async collect() {
    if (this.plugin.settings.analyticsCache) {
      return this.plugin.settings.analyticsCache;
    }
    return await this.refresh();
  }
  async refresh() {
    const scopeFiles = this.getScopeFiles();
    let mastery = {
      level1: 0,
      level2: 0,
      level3: 0,
      level4: 0,
      level5: 0
    };
    let knowledgeCount = 0;
    for (const file of scopeFiles) {
      if (file.path.startsWith(
        "01 Knowledge"
      )) {
        knowledgeCount++;
        const content = await this.vault.read(file);
        const result = content.match(
          /mastery:\s*(\d)/
        );
        if (result) {
          const level = Number(result[1]);
          mastery[`level${level}`]++;
        }
      }
    }
    const data = {
      totalFiles: scopeFiles.length,
      knowledgeCount,
      recentUpdates: scopeFiles.filter(
        (f) => Date.now() - f.stat.mtime < 7 * 24 * 60 * 60 * 1e3
      ).length,
      mastery,
      review: {
        total: 0,
        needReview: 0
      },
      lastUpdated: Date.now()
    };
    this.plugin.settings.analyticsCache = data;
    await this.plugin.saveSettings();
    return data;
  }
  async getActivity(files) {
    var _a, _b, _c, _d;
    const result = [];
    for (const file of files) {
      const content = await this.vault.read(file);
      const noteData = (_a = this.plugin.storage.getData().notes[file.path]) != null ? _a : {
        openCount: 0,
        totalActiveTime: 0,
        lastOpened: 0
      };
      const activity = {
        openCount: (_b = noteData.openCount) != null ? _b : 0,
        editCount: 0,
        stayTime: ((_c = noteData.totalActiveTime) != null ? _c : 0) * 1e3,
        lastOpen: (_d = noteData.lastOpened) != null ? _d : 0,
        lastEdit: 0
      };
      const openCount = activity.openCount;
      const editCount = activity.editCount;
      const stayTime = activity.stayTime;
      const now = Date.now();
      const daysSinceOpen = activity.lastOpen ? (now - activity.lastOpen) / 864e5 : 999;
      const daysSinceEdit = activity.lastEdit ? (now - activity.lastEdit) / 864e5 : 999;
      const openScore = activity.openCount * Math.exp(
        -daysSinceOpen / 60
      );
      const editScore = activity.editCount * Math.exp(
        -daysSinceEdit / 45
      );
      const stayScore = activity.stayTime / 36e5 * 0.5;
      const score = openScore * 0.4 + editScore * 0.35 + stayScore * 0.15 + Math.max(
        0,
        100 - daysSinceOpen
      ) * 0.1;
      result.push({
        title: file.basename,
        path: file.path,
        score,
        openCount,
        editCount,
        stayTime,
        lastModified: file.stat.mtime
      });
    }
    return result;
  }
  async getForgettingData(files) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const activities = [];
    const data = this.plugin.storage.getData();
    for (const file of files) {
      const noteData = (_a = data.notes[file.path]) != null ? _a : {
        path: file.path,
        openCount: 0,
        totalActiveTime: 0,
        lastOpened: 0,
        created: file.stat.ctime
      };
      activities.push({
        path: file.path,
        openCount: (_b = noteData.openCount) != null ? _b : 0,
        totalActiveTime: (_c = noteData.totalActiveTime) != null ? _c : 0,
        lastOpened: (_d = noteData.lastOpened) != null ? _d : 0,
        created: (_e = noteData.created) != null ? _e : file.stat.ctime,
        reviewCount: (_f = noteData.reviewCount) != null ? _f : 0,
        lastReviewed: (_g = noteData.lastReviewed) != null ? _g : 0,
        memoryStrength: (_h = noteData.memoryStrength) != null ? _h : 0
      });
    }
    return this.forgettingCalculator.calculate(
      activities
    );
  }
};

// views/AnalyticsView.ts
var import_obsidian2 = require("obsidian");
var ANALYTICS_VIEW = "open-lens-analytics";
var AnalyticsView = class extends import_obsidian2.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
  }
  getViewType() {
    return ANALYTICS_VIEW;
  }
  getDisplayText() {
    return "Analytics";
  }
  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.createEl(
      "h2",
      {
        text: "\u{1F4CA} Open Lens Analytics"
      }
    );
    const data = await this.plugin.analytics.collect();
    const card = container.createDiv(
      "analytics-card"
    );
    card.createEl(
      "p",
      {
        text: `\u{1F4DA} Knowledge: ${data.knowledgeCount}`
      }
    );
    card.createEl(
      "p",
      {
        text: `\u{1F4C4} Files: ${data.totalFiles}`
      }
    );
    card.createEl(
      "p",
      {
        text: `\u{1F525} Updated this week: ${data.recentUpdates}`
      }
    );
    container.createEl(
      "h3",
      {
        text: "\u{1F9E0} Mastery"
      }
    );
    Object.entries(
      data.mastery
    ).forEach(
      ([level, count]) => {
        container.createEl(
          "p",
          {
            text: `${level}: ${count}`
          }
        );
      }
    );
  }
};

// src/components/ActivityHeatmap.ts
var import_obsidian4 = require("obsidian");

// src/ActivityHeatmapModal.ts
var import_obsidian3 = require("obsidian");
var ActivityHeatmapModal = class extends import_obsidian3.Modal {
  constructor(plugin, options = {}, onSave = null, sourcePath = "", blockId = "") {
    super(plugin.app);
    this.inputs = {};
    this.sourcePath = "";
    this.limit = Number();
    this.sourcePath = sourcePath;
    this.blockId = blockId;
    this.plugin = plugin;
    this.options = {
      scope: "vault",
      limit: 10,
      background: "#202020",
      cardColor: "#2a2a2a",
      barColor: "#dc81cf",
      ...options
    };
    this.scopeMode = this.options.scope === "vault" ? "vault" : "path";
    this.onSave = onSave;
  }
  renderPathInput() {
    if (this.pathSetting) {
      this.pathSetting.empty();
    }
    if (this.scopeMode === "path") {
      this.pathSetting = this.contentEl.createDiv();
      new import_obsidian3.Setting(
        this.pathSetting
      ).setName(
        "Relative Path"
      ).setDesc(
        "Folder or file path inside your vault"
      ).addText(
        (text) => {
          text.setPlaceholder(
            "01 Knowledge/AI"
          );
          text.setValue(
            this.options.scope === "vault" ? "" : this.options.scope
          );
          text.onChange(
            (value) => {
              this.sourcePath = value;
              this.options.scope = value;
            }
          );
        }
      );
    }
  }
  onOpen() {
    console.log(
      "ACTIVITY MODAL OPEN"
    );
    const {
      contentEl
    } = this;
    contentEl.empty();
    this.pathSetting = contentEl.createDiv();
    contentEl.createEl(
      "h2",
      {
        text: "Insert Activity Heatmap"
      }
    );
    new import_obsidian3.Setting(this.contentEl).setName(
      "Scope Type"
    ).setDesc(
      "Vault path, folder or file"
    ).addDropdown(
      (dropdown) => {
        dropdown.addOption(
          "vault",
          "Entire Vault"
        ).addOption(
          "path",
          "Custom Path"
        ).setValue(
          this.scopeMode
        ).onChange(
          (value) => {
            this.scopeMode = value;
            if (value === "vault") {
              this.options.scope = "vault";
            } else {
              if (this.options.scope === "vault") {
                this.options.scope = "";
              }
            }
            this.renderPathInput();
          }
        );
      }
    );
    this.renderPathInput();
    new import_obsidian3.Setting(contentEl).setName(
      "Limit"
    ).addText(
      (text) => {
        text.setValue(
          String(this.options.limit)
        );
        text.onChange(
          (value) => {
            this.options.limit = Number(value);
          }
        );
      }
    );
    new import_obsidian3.Setting(contentEl).setName(
      "Component Background"
    ).addColorPicker(
      (picker) => {
        var _a;
        picker.setValue(
          (_a = this.options.background) != null ? _a : "#202020"
        );
        picker.onChange(
          (value) => {
            this.options.background = value;
          }
        );
      }
    );
    new import_obsidian3.Setting(contentEl).setName(
      "Card Background"
    ).addColorPicker(
      (picker) => {
        var _a;
        picker.setValue(
          (_a = this.options.cardColor) != null ? _a : "#2a2a2a"
        );
        picker.onChange(
          (value) => {
            this.options.cardColor = value;
          }
        );
      }
    );
    new import_obsidian3.Setting(contentEl).setName(
      "Heat Bar Color"
    ).addColorPicker(
      (picker) => {
        var _a;
        picker.setValue(
          (_a = this.options.barColor) != null ? _a : "#7c3aed"
        );
        picker.onChange(
          (value) => {
            this.options.barColor = value;
          }
        );
      }
    );
    new import_obsidian3.Setting(contentEl).addButton(
      (button) => {
        button.setButtonText(
          "Save"
        ).setCta().onClick(
          () => {
            console.log("SAVE BUTTON CLICK");
            this.save();
          }
        );
      }
    );
  }
  save() {
    console.log(
      "ENTER SAVE FUNCTION"
    );
    if (this.onSave) {
      console.log(
        "CALL ONSAVE"
      );
      this.onSave(
        this.options
      );
    } else {
      this.insert();
    }
    this.close();
  }
  insert() {
    console.log(
      "INSERT FUNCTION"
    );
    const view = this.app.workspace.getActiveViewOfType(
      import_obsidian3.MarkdownView
    );
    if (!view) {
      new import_obsidian3.Notice(
        "No active markdown file"
      );
      return;
    }
    const editor = view.editor;
    if (!this.blockId) {
      this.blockId = "forgetting-" + Date.now();
    }
    const block = `
\`\`\`open-lens
type:activity
id:${this.blockId}
scope:${this.scopeMode === "vault" ? "vault" : this.sourcePath}
limit:${this.options.limit}
background:${this.options.background}
cardColor:${this.options.cardColor}
barColor:${this.options.barColor}
\`\`\`
`;
    view.editor.replaceSelection(
      block
    );
  }
  updateBlock() {
    console.log(
      "update existing heatmap",
      this.options
    );
  }
};

// src/components/ActivityHeatmap.ts
var ActivityHeatmap = class {
  constructor(plugin, store, analyticsManager, sourcePath = "", blockId = "") {
    this.limit = 10;
    this.currentData = [];
    this.currentOptions = {};
    console.log(
      "CONSTRUCTOR ARGUMENT:",
      JSON.stringify(sourcePath)
    );
    this.plugin = plugin;
    this.store = store;
    this.analyticsManager = analyticsManager;
    this.sourcePath = sourcePath;
    this.blockId = blockId;
    console.log(
      "HEATMAP SOURCE RECEIVED",
      sourcePath
    );
  }
  parse(source) {
  }
  render(container, data, options) {
    var _a;
    this.currentOptions = {
      ...options
    };
    try {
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
      const wrapper = container.createDiv(
        {
          cls: "openlens-heatmap"
        }
      );
      const header = wrapper.createDiv(
        {
          cls: "openlens-heatmap-header"
        }
      );
      header.createEl(
        "h3",
        {
          text: "\u{1F525} Knowledge Activity"
        }
      );
      const setting = header.createEl(
        "button",
        {
          text: "\u2699"
        }
      );
      setting.addEventListener(
        "click",
        () => {
          new ActivityHeatmapModal(
            this.plugin,
            this.currentOptions,
            async (newOptions) => {
              console.log(
                "NEW OPTIONS",
                newOptions
              );
              await this.updateMarkdownBlock(
                newOptions
              );
              const files = newOptions.scope === "vault" ? this.plugin.app.vault.getMarkdownFiles() : this.plugin.app.vault.getMarkdownFiles().filter(
                (file) => file.path.startsWith(
                  newOptions.scope
                )
              );
              const newData = await this.plugin.analytics.getActivity(
                files
              );
            },
            this.sourcePath
          ).open();
        }
      );
      const notes = [...data].sort(
        (a, b) => {
          if (b.score !== a.score) {
            return b.score - a.score;
          }
          return b.lastModified - a.lastModified;
        }
      ).slice(
        0,
        (_a = options.limit) != null ? _a : 10
      );
      if (notes.length === 0) {
        container.createEl(
          "p",
          {
            text: "No activity data yet."
          }
        );
        return;
      }
      notes.forEach(
        (note) => {
          const item = container.createDiv(
            "openlens-activity-card"
          );
          item.setAttribute(
            "title",
            `
\u6253\u5F00\u6B21\u6570: ${note.openCount}

\u7F16\u8F91\u6B21\u6570: ${note.editCount}

\u9605\u8BFB\u65F6\u95F4:
${Math.round(
              note.stayTime / 6e4
            )}
\u5206\u949F

Score:
${Math.round(note.score)}
`
          );
          item.addEventListener(
            "click",
            (e) => {
              if (e.ctrlKey) {
                this.plugin.app.workspace.openLinkText(
                  note.path,
                  "",
                  false
                );
                return;
              }
              new import_obsidian4.Notice(
                `
${note.title}

\u6253\u5F00:
${note.openCount}

\u7F16\u8F91:
${note.editCount}

\u9605\u8BFB:
${Math.round(note.stayTime / 6e4)}
\u5206\u949F

Score:
${Math.round(note.score)}
`
              );
            }
          );
          const name = item.createDiv(
            "openlens-note-name"
          );
          name.setText(
            note.title
          );
          const barWrapper = item.createDiv(
            "openlens-bar-wrapper"
          );
          const bar = barWrapper.createDiv(
            "openlens-bar"
          );
          const maxScore = Math.max(
            ...data.map(
              (n) => n.score
            ),
            1
          );
          const width = note.score / maxScore * 100;
          bar.style.width = `${width}%`;
          const stayScore = Math.min(
            note.stayTime / 36e5,
            10
          );
          const intensity = Math.min(
            (note.editCount * 0.6 + stayScore * 0.4) / 10,
            1
          );
          bar.style.opacity = String(
            0.25 + intensity * 0.75
          );
          const score = item.createDiv(
            "openlens-score"
          );
          score.setText(
            `${Math.round(note.score)}`
          );
        }
      );
    } catch (error) {
      console.error(
        "OpenLens Heatmap Render Error:",
        error
      );
      container.createEl(
        "p",
        {
          text: "Heatmap render failed. Check console."
        }
      );
    }
  }
  async updateBlock(options) {
    const abstractFile = this.plugin.app.vault.getAbstractFileByPath(
      this.sourcePath
    );
    if (!(abstractFile instanceof import_obsidian4.TFile)) {
      return;
    }
    let content = await this.plugin.app.vault.read(
      abstractFile
    );
    const blockRegex = /```open-lens[\s\S]*?```/;
    const newBlock = `
\`\`\`open-lens
type:activity
scope:${options.scope}
limit:${options.limit}
background:${options.background}
cardColor:${options.cardColor}
barColor:${options.barColor}
\`\`\`
`;
    content = content.replace(
      blockRegex,
      newBlock.trim()
    );
    await this.plugin.app.vault.modify(
      abstractFile,
      content
    );
  }
  async updateMarkdownBlock(newOptions) {
    if (!this.sourcePath) {
      console.warn(
        "No source path"
      );
      return;
    }
    const file = this.plugin.app.vault.getAbstractFileByPath(
      this.sourcePath
    );
    if (!(file instanceof import_obsidian4.TFile)) {
      console.warn(
        "Not a markdown file"
      );
      return;
    }
    let content = await this.plugin.app.vault.read(file);
    const blockRegex = new RegExp(
      "```open-lens\\s*type:activity\\s*id:" + this.blockId + "[\\s\\S]*?```"
    );
    const newBlock = `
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
    content = content.replace(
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
};

// src/components/ForgettingReminder.ts
var import_obsidian6 = require("obsidian");

// src/ForgettingReminderModal.ts
var import_obsidian5 = require("obsidian");
var ForgettingReminderModal = class extends import_obsidian5.Modal {
  constructor(plugin, options = {}, onSave = null, sourcePath = "", blockId = "") {
    super(plugin.app);
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    this.blockId = blockId;
    if (!this.blockId) {
      this.blockId = "forgetting-" + Date.now();
    }
    this.onSave = onSave;
    this.options = {
      scope: "vault",
      limit: 10,
      background: "#202020",
      cardColor: "#2a2a2a",
      displayMode: "fill",
      lowRiskColor: "#4ade80",
      mediumRiskColor: "#facc15",
      highRiskColor: "#ef4444",
      ...options
    };
    this.scopeMode = this.options.scope === "vault" ? "vault" : "path";
    this.onSave = onSave;
    this.sourcePath = sourcePath;
    if (!this.options.scope) {
      this.options.scope = "vault";
    }
  }
  onOpen() {
    const {
      contentEl
    } = this;
    contentEl.empty();
    contentEl.createEl(
      "h2",
      {
        text: this.sourcePath ? "Edit Forgetting Reminder" : "Insert Forgetting Reminder"
      }
    );
    this.pathSetting = contentEl.createDiv();
    new import_obsidian5.Setting(this.contentEl).setName(
      "Scope Type"
    ).setDesc(
      "Vault path, folder or file"
    ).addDropdown(
      (dropdown) => {
        dropdown.addOption(
          "vault",
          "Entire Vault"
        ).addOption(
          "path",
          "Custom Path"
        ).setValue(
          this.scopeMode
        ).onChange(
          (value) => {
            this.scopeMode = value;
            if (value === "vault") {
              this.options.scope = "vault";
            } else {
              if (this.options.scope === "vault") {
                this.options.scope = "";
              }
            }
            this.renderPathInput();
          }
        );
      }
    );
    this.renderPathInput();
    new import_obsidian5.Setting(contentEl).setName(
      "Limit"
    ).addText(
      (text) => {
        text.setValue(
          String(
            this.options.limit
          )
        );
        text.onChange(
          (value) => {
            this.options.limit = Number(value);
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "Display Mode"
    ).setDesc(
      "Component layout style"
    ).addDropdown(
      (dropdown) => {
        dropdown.addOption(
          "compact",
          "Compact"
        ).addOption(
          "fill",
          "Fill"
        ).setValue(
          this.options.displayMode
        ).onChange(
          (value) => {
            this.options.displayMode = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "Component Background"
    ).addColorPicker(
      (picker) => {
        picker.setValue(
          this.options.background
        );
        picker.onChange(
          (value) => {
            this.options.background = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "Card Background"
    ).addColorPicker(
      (picker) => {
        picker.setValue(
          this.options.cardColor
        );
        picker.onChange(
          (value) => {
            this.options.cardColor = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "Low Risk Color"
    ).addColorPicker(
      (picker) => {
        picker.setValue(
          this.options.lowRiskColor
        );
        picker.onChange(
          (value) => {
            this.options.lowRiskColor = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "Medium Risk Color"
    ).addColorPicker(
      (picker) => {
        picker.setValue(
          this.options.mediumRiskColor
        );
        picker.onChange(
          (value) => {
            this.options.mediumRiskColor = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).setName(
      "High Risk Color"
    ).addColorPicker(
      (picker) => {
        picker.setValue(
          this.options.highRiskColor
        );
        picker.onChange(
          (value) => {
            this.options.highRiskColor = value;
          }
        );
      }
    );
    new import_obsidian5.Setting(contentEl).addButton(
      (button) => {
        button.setButtonText(
          "Save"
        ).setCta().onClick(
          () => {
            this.save();
          }
        );
      }
    );
  }
  save() {
    if (this.onSave) {
      this.onSave(
        this.options
      );
    } else {
      const view = this.app.workspace.getActiveViewOfType(
        import_obsidian5.MarkdownView
      );
      if (!view) {
        new import_obsidian5.Notice(
          "No active markdown file"
        );
        return;
      }
      const editor = view.editor;
      if (!this.blockId) {
        this.blockId = "forgetting-" + Date.now();
      }
      const block = `
\`\`\`open-lens
type:forgetting
id:${this.blockId}
scope:${this.options.scope}
limit:${this.options.limit}
displayMode:${this.options.displayMode}
background:${this.options.background}
cardColor:${this.options.cardColor}
lowRiskColor:${this.options.lowRiskColor}
mediumRiskColor:${this.options.mediumRiskColor}
highRiskColor:${this.options.highRiskColor}
\`\`\`
`;
      view.editor.replaceSelection(
        block
      );
    }
    this.close();
  }
  renderPathInput() {
    if (this.pathSetting) {
      this.pathSetting.empty();
    }
    if (this.scopeMode === "path") {
      new import_obsidian5.Setting(
        this.pathSetting
      ).setName(
        "Relative Path"
      ).setDesc(
        "Folder or file path inside your vault"
      ).addText(
        (text) => {
          text.setPlaceholder(
            "01 Knowledge/AI"
          );
          text.setValue(
            this.options.scope === "vault" ? "" : this.options.scope
          );
          text.onChange(
            (value) => {
              this.options.scope = value;
            }
          );
        }
      );
    }
  }
};

// src/components/ForgettingReminder.ts
var ForgettingReminder = class {
  constructor(plugin, store, analyticsManager, sourcePath = "", blockId = "") {
    this.currentData = [];
    this.currentOptions = {};
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    this.blockId = blockId;
  }
  render(container, data, options) {
    var _a, _b;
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
    const wrapper = container.createDiv(
      {
        cls: "openlens-forgetting"
      }
    );
    const header = wrapper.createDiv(
      {
        cls: "openlens-forgetting-header"
      }
    );
    const title = header.createEl(
      "h3",
      {
        text: "\u{1F9E0} Forgetting Reminder"
      }
    );
    const setting = header.createEl(
      "button",
      {
        text: "\u2699"
      }
    );
    setting.addEventListener(
      "click",
      () => {
        new ForgettingReminderModal(
          this.plugin,
          this.currentOptions,
          async (newOptions) => {
            await this.updateMarkdownBlock(
              newOptions
            );
          },
          this.sourcePath,
          this.blockId
        ).open();
      }
    );
    const notes = [...data].sort(
      (a, b) => b.forgettingScore - a.forgettingScore
    ).slice(
      0,
      (_a = options.limit) != null ? _a : 10
    );
    if (notes.length === 0) {
      wrapper.createEl(
        "p",
        {
          text: "No forgetting data yet."
        }
      );
      return;
    }
    const mode = (_b = options.displayMode) != null ? _b : "fill";
    const grid = wrapper.createDiv(
      {
        cls: `openlens-forgetting-grid ${mode}`
      }
    );
    notes.forEach(
      (note) => {
        const item = grid.createDiv(
          {
            cls: `openlens-forgetting-item ${mode}`
          }
        );
        const title2 = item.createDiv(
          {
            cls: "openlens-forgetting-title"
          }
        );
        title2.setText(
          note.title
        );
        title2.addEventListener(
          "click",
          (e) => {
            e.stopPropagation();
            this.plugin.app.workspace.openLinkText(
              note.path,
              "",
              false
            );
          }
        );
        const score = item.createDiv(
          {
            cls: "openlens-forgetting-score"
          }
        );
        score.setText(
          String(
            note.forgettingScore
          )
        );
        score.addEventListener(
          "click",
          (e) => {
            e.stopPropagation();
            new import_obsidian6.Notice(
              `
${note.title}


Forgetting Risk:
${note.forgettingScore}


Last Review:
${new Date(
                note.lastReviewed
              ).toLocaleDateString()}


Open Count:
${note.openCount}


Reading Time:
${Math.round(
                note.stayTime / 60
              )}
 minutes
`
            );
          }
        );
        const dot = item.createDiv(
          {
            cls: "openlens-risk-dot"
          }
        );
        dot.style.background = this.getRiskColor(
          note.forgettingScore,
          options
        );
      }
    );
  }
  async updateMarkdownBlock(newOptions) {
    console.log(
      "FORGETTING UPDATE",
      this.sourcePath
    );
    if (!this.sourcePath) {
      console.warn(
        "No source path"
      );
      return;
    }
    const file = this.plugin.app.vault.getAbstractFileByPath(
      this.sourcePath
    );
    if (!(file instanceof import_obsidian6.TFile)) {
      console.warn(
        "Invalid markdown file"
      );
      return;
    }
    let content = await this.plugin.app.vault.read(
      file
    );
    const blockRegex = new RegExp(
      "```open-lens\\s*type:forgetting\\s*id:" + this.blockId + "[\\s\\S]*?```"
    );
    const newBlock = `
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
    const updatedContent = content.replace(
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
  getRiskColor(score, options) {
    var _a, _b, _c;
    if (score < 30) {
      return (_a = options.lowRiskColor) != null ? _a : "#4ade80";
    }
    if (score < 70) {
      return (_b = options.mediumRiskColor) != null ? _b : "#facc15";
    }
    return (_c = options.highRiskColor) != null ? _c : "#ef4444";
  }
};

// OpenLensRenderer.ts
var OpenLensRenderer = class {
  constructor(plugin) {
    this.plugin = plugin;
  }
  parse(source) {
    const config = {};
    source.split("\n").forEach(
      (line) => {
        const [
          key,
          value
        ] = line.split(":").map(
          (x) => x.trim()
        );
        if (key && value) {
          config[key] = value;
        }
      }
    );
    return config;
  }
  register() {
    this.plugin.registerMarkdownCodeBlockProcessor(
      "open-lens",
      async (source, el, ctx) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
        console.log(
          "BLOCK SOURCE PATH",
          ctx.sourcePath
        );
        const config = this.parse(source);
        console.log(
          "OPEN LENS RAW CONFIG",
          source
        );
        console.log(
          "OPEN LENS PARSED CONFIG",
          config
        );
        if (config.type === "activity") {
          const files = this.plugin.scopeResolver.resolve(
            (_a = config.scope) != null ? _a : "vault"
          );
          const data = await this.plugin.analytics.getActivity(
            files
          );
          const options = {
            scope: (_b = config.scope) != null ? _b : "vault",
            limit: Number((_c = config.limit) != null ? _c : 10),
            background: (_d = config.background) != null ? _d : "#202020",
            cardColor: (_e = config.cardColor) != null ? _e : "#2a2a2a",
            barColor: (_f = config.barColor) != null ? _f : "#dc81cf"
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
          ).render(
            el,
            data,
            options
          );
        }
        if (config.type === "forgetting") {
          const files = this.plugin.scopeResolver.resolve(
            (_g = config.scope) != null ? _g : "vault"
          );
          const data = await this.plugin.analytics.getForgettingData(
            files
          );
          const options = {
            scope: (_h = config.scope) != null ? _h : "vault",
            limit: Number(
              (_i = config.limit) != null ? _i : 10
            ),
            displayMode: (_j = config.displayMode) != null ? _j : "fill",
            background: (_k = config.background) != null ? _k : "#202020",
            cardColor: (_l = config.cardColor) != null ? _l : "#2a2a2a",
            lowRiskColor: (_m = config.lowRiskColor) != null ? _m : "#4ade80",
            mediumRiskColor: (_n = config.mediumRiskColor) != null ? _n : "#facc15",
            highRiskColor: (_o = config.highRiskColor) != null ? _o : "#ef4444"
          };
          new ForgettingReminder(
            this.plugin,
            this.plugin.analyticsStore,
            this.plugin.analyticsManager,
            ctx.sourcePath,
            config.id
          ).render(
            el,
            data,
            options
          );
        }
      }
    );
  }
};

// ScopeResolver.ts
var ScopeResolver = class {
  constructor(app) {
    this.app = app;
  }
  /**
   * 根据路径获取文件
   */
  resolve(scope) {
    const files = this.app.vault.getMarkdownFiles();
    if (scope === "vault") {
      return files;
    }
    const scopes = Array.isArray(scope) ? scope : [scope];
    return files.filter(
      (file) => {
        return scopes.some(
          (path) => {
            if (file.path === path) {
              return true;
            }
            if (file.path.startsWith(
              path + "/"
            )) {
              return true;
            }
            return false;
          }
        );
      }
    );
  }
};

// src/modules/AnalyticsStore.ts
var AnalyticsStore = class {
  constructor(plugin, storage) {
    this.data = {};
    this.plugin = plugin;
    this.storage = storage;
  }
  async load() {
    var _a;
    const saved = this.storage.getData();
    this.data = (_a = saved == null ? void 0 : saved.notes) != null ? _a : {};
  }
  async save() {
    await this.plugin.saveData({
      analytics: this.data
    });
  }
  async update(path, changes) {
    const old = this.data[path] || {
      path,
      openCount: 0,
      editCount: 0,
      totalActiveTime: 0,
      lastOpened: 0,
      lastEdited: 0,
      created: Date.now(),
      reviewCount: 0,
      lastReviewed: 0,
      memoryStrength: 0
    };
    this.data[path] = {
      ...old,
      ...changes
    };
    await this.save();
  }
};

// main.ts
console.log("MAIN TS VERSION TEST");
var OpenLensPlugin = class extends import_obsidian7.Plugin {
  async saveSettings() {
    await this.saveData(
      this.settings
    );
  }
  async onload() {
    this.settings = Object.assign(
      {
        trackingEnabled: true,
        trackedFolders: [],
        trackReadingTime: true,
        analyticsScope: "vault",
        analyticsPaths: []
      },
      await this.loadData()
    );
    this.scopeResolver = new ScopeResolver(
      this.app
    );
    new OpenLensRenderer(this).register();
    this.addCommand({
      id: "insert-activity-heatmap",
      name: "Insert Activity Heatmap",
      callback: () => {
        console.log(
          "INSERT HEATMAP COMMAND RUN"
        );
        new ActivityHeatmapModal(
          this
        ).open();
      }
    });
    this.addCommand({
      id: "insert-forgetting-reminder",
      name: "Insert Forgetting Reminder",
      callback: () => {
        new ForgettingReminderModal(
          this
        ).open();
      }
    });
    console.log(
      "Open Lens loaded"
    );
    this.storage = new StorageManager(this);
    await this.storage.load();
    this.analyticsStore = new AnalyticsStore(this, this.storage);
    await this.analyticsStore.load();
    this.tracker = new Tracker(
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
    this.analytics = new AnalyticsManager(
      this.app.vault,
      this
    );
    this.registerView(
      ANALYTICS_VIEW,
      (leaf) => new AnalyticsView(
        leaf,
        this
      )
    );
    this.addCommand({
      id: "open-analytics",
      name: "Open Analytics Dashboard",
      callback: async () => {
        const leaf = this.app.workspace.getLeaf(true);
        await leaf.setViewState({
          type: ANALYTICS_VIEW,
          active: true
        });
      }
    });
    this.addCommand({
      id: "refresh-analytics",
      name: "Refresh Analytics Data",
      callback: async () => {
        var _a;
        await this.analytics.refresh();
        this.analyticsStore = (_a = this.analyticsStore) != null ? _a : new AnalyticsStore(
          this,
          this.storage
        );
        await this.analyticsStore.load();
        this.app.workspace.getLeavesOfType("markdown").forEach(
          (leaf) => {
            const view = leaf.view;
            if (view.previewMode) {
              view.previewMode.rerender(true);
            }
          }
        );
        new import_obsidian8.Notice(
          "Analytics updated"
        );
      }
    });
    console.log(
      "Storage initialized"
    );
  }
  onunload() {
    console.log(
      "Open Lens unloaded"
    );
  }
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsibWFpbi50cyIsICJzcmMvbW9kdWxlcy9zdG9yYWdlLnRzIiwgInNyYy9tb2R1bGVzL3RyYWNrZXIudHMiLCAic3JjL21vZHVsZXMvc2V0dGluZ3MudHMiLCAic3JjL21vZHVsZXMvRm9yZ2V0dGluZ0NhbGN1bGF0b3IudHMiLCAic3JjL21vZHVsZXMvQW5hbHl0aWNzTWFuYWdlci50cyIsICJ2aWV3cy9BbmFseXRpY3NWaWV3LnRzIiwgInNyYy9jb21wb25lbnRzL0FjdGl2aXR5SGVhdG1hcC50cyIsICJzcmMvQWN0aXZpdHlIZWF0bWFwTW9kYWwudHMiLCAic3JjL2NvbXBvbmVudHMvRm9yZ2V0dGluZ1JlbWluZGVyLnRzIiwgInNyYy9Gb3JnZXR0aW5nUmVtaW5kZXJNb2RhbC50cyIsICJPcGVuTGVuc1JlbmRlcmVyLnRzIiwgIlNjb3BlUmVzb2x2ZXIudHMiLCAic3JjL21vZHVsZXMvQW5hbHl0aWNzU3RvcmUudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCB7IFBsdWdpbiB9IGZyb20gXCJvYnNpZGlhblwiO1xyXG5pbXBvcnQgeyBOb3RpY2UsIE1hcmtkb3duVmlldyB9IGZyb20gXCJvYnNpZGlhblwiO1xyXG5jb25zb2xlLmxvZyhcIk1BSU4gVFMgVkVSU0lPTiBURVNUXCIpO1xyXG5pbXBvcnQgeyBTdG9yYWdlTWFuYWdlciB9IGZyb20gXCIuL3NyYy9tb2R1bGVzL3N0b3JhZ2VcIjtcclxuaW1wb3J0IHsgVHJhY2tlciB9IGZyb20gXCIuL3NyYy9tb2R1bGVzL3RyYWNrZXJcIjtcclxuaW1wb3J0IHsgQW5hbHl0aWNzU2V0dGluZ3MgfSBmcm9tIFwiLi9zcmMvdHlwZXMvaW5kZXhcIjtcclxuaW1wb3J0IHsgQW5hbHl0aWNzU2V0dGluZ1RhYiB9IGZyb20gXCIuL3NyYy9tb2R1bGVzL3NldHRpbmdzXCI7XHJcbmltcG9ydCB7IEFuYWx5dGljc01hbmFnZXIgfSBmcm9tIFwiLi9zcmMvbW9kdWxlcy9BbmFseXRpY3NNYW5hZ2VyXCI7XHJcbmltcG9ydCB7IEFOQUxZVElDU19WSUVXLCBBbmFseXRpY3NWaWV3fSBmcm9tIFwiLi92aWV3cy9BbmFseXRpY3NWaWV3XCI7XHRcclxuaW1wb3J0IHtPcGVuTGVuc1JlbmRlcmVyfSBmcm9tIFwiLi9PcGVuTGVuc1JlbmRlcmVyXCI7XHJcbmltcG9ydCB7U2NvcGVSZXNvbHZlcn1mcm9tIFwiLi9TY29wZVJlc29sdmVyXCI7XHJcbmltcG9ydCB7QWN0aXZpdHlIZWF0bWFwTW9kYWx9IGZyb20gXCIuL3NyYy9BY3Rpdml0eUhlYXRtYXBNb2RhbFwiO1xyXG5pbXBvcnQgeyBBbmFseXRpY3NEYXRhIH0gZnJvbSBcIi4vc3JjL21vZHVsZXMvYW5hbHl0aWNzXCI7XHJcbmltcG9ydCB7IEFjdGl2aXR5SGVhdG1hcCB9IGZyb20gXCIuL3NyYy9jb21wb25lbnRzL0FjdGl2aXR5SGVhdG1hcFwiO1xyXG5pbXBvcnQgeyBBbmFseXRpY3NTdG9yZSB9IGZyb20gJy4vc3JjL21vZHVsZXMvQW5hbHl0aWNzU3RvcmUnO1xyXG5pbXBvcnQge0ZvcmdldHRpbmdSZW1pbmRlck1vZGFsfSBmcm9tIFwiLi9zcmMvRm9yZ2V0dGluZ1JlbWluZGVyTW9kYWxcIjtcclxuXHJcblxyXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBPcGVuTGVuc1BsdWdpbiBleHRlbmRzIFBsdWdpbiB7XHJcblxyXG5cclxuXHRzdG9yYWdlITogU3RvcmFnZU1hbmFnZXI7XHJcblx0dHJhY2tlciE6IFRyYWNrZXI7XHJcblx0c2V0dGluZ3MhOiBBbmFseXRpY3NTZXR0aW5ncztcclxuXHRhbmFseXRpY3MhOiBBbmFseXRpY3NNYW5hZ2VyO1xyXG5cdHNjb3BlUmVzb2x2ZXIhOlNjb3BlUmVzb2x2ZXI7XHJcblx0YW5hbHl0aWNzU3RvcmUhOkFuYWx5dGljc1N0b3JlO1xyXG5cdGFzeW5jIHNhdmVTZXR0aW5ncygpe1xyXG5cclxuXHRhd2FpdCB0aGlzLnNhdmVEYXRhKFxyXG5cdFx0dGhpcy5zZXR0aW5nc1xyXG5cdCk7XHJcblxyXG59XHJcbiAgICBcclxuXHJcblx0YXN5bmMgb25sb2FkKCl7XHJcblx0XHRcclxuXHRcdHRoaXMuc2V0dGluZ3MgPSBPYmplY3QuYXNzaWduKFxyXG5cdHtcclxuXHRcdHRyYWNraW5nRW5hYmxlZDp0cnVlLFxyXG5cclxuXHRcdHRyYWNrZWRGb2xkZXJzOltdLFxyXG5cclxuXHRcdHRyYWNrUmVhZGluZ1RpbWU6dHJ1ZSxcclxuXHRcdFxyXG5cdFx0YW5hbHl0aWNzU2NvcGU6XCJ2YXVsdFwiLFxyXG5cclxuICAgICAgICBhbmFseXRpY3NQYXRoczpbXVxyXG5cdH0sXHJcblxyXG5cdGF3YWl0IHRoaXMubG9hZERhdGEoKVxyXG4pO1xyXG5cclxuXHJcbiAgICAgICAgdGhpcy5zY29wZVJlc29sdmVyID1cclxubmV3IFNjb3BlUmVzb2x2ZXIoXHJcbnRoaXMuYXBwXHJcbik7XHJcblxyXG5uZXcgT3BlbkxlbnNSZW5kZXJlcih0aGlzKVxyXG4ucmVnaXN0ZXIoKTtcclxuXHJcbnRoaXMuYWRkQ29tbWFuZCh7XHJcblxyXG5pZDpcImluc2VydC1hY3Rpdml0eS1oZWF0bWFwXCIsXHJcblxyXG5uYW1lOlwiSW5zZXJ0IEFjdGl2aXR5IEhlYXRtYXBcIixcclxuXHJcbmNhbGxiYWNrOigpPT57XHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJJTlNFUlQgSEVBVE1BUCBDT01NQU5EIFJVTlwiXHJcbik7XHJcblxyXG5cclxubmV3IEFjdGl2aXR5SGVhdG1hcE1vZGFsKFxyXG50aGlzXHJcbilcclxuLm9wZW4oKTtcclxuXHJcbn1cclxuXHJcbn0pO1xyXG5cclxudGhpcy5hZGRDb21tYW5kKHtcclxuXHJcbmlkOlwiaW5zZXJ0LWZvcmdldHRpbmctcmVtaW5kZXJcIixcclxuXHJcbm5hbWU6XCJJbnNlcnQgRm9yZ2V0dGluZyBSZW1pbmRlclwiLFxyXG5cclxuXHJcbmNhbGxiYWNrOigpPT57XHJcblxyXG5cclxubmV3IEZvcmdldHRpbmdSZW1pbmRlck1vZGFsKFxyXG50aGlzXHJcbilcclxuLm9wZW4oKTtcclxuXHJcblxyXG59XHJcblxyXG5cclxufSk7XHJcblxyXG5cclxuXHRcdGNvbnNvbGUubG9nKFxyXG5cdFx0XHRcIk9wZW4gTGVucyBsb2FkZWRcIlxyXG5cdFx0KTtcclxuXHJcblxyXG5cclxuXHRcdHRoaXMuc3RvcmFnZSA9IG5ldyBTdG9yYWdlTWFuYWdlcih0aGlzKTtcclxuXHJcblx0XHRhd2FpdCB0aGlzLnN0b3JhZ2UubG9hZCgpO1xyXG5cclxuXHRcdHRoaXMuYW5hbHl0aWNzU3RvcmUgPVxyXG5uZXcgQW5hbHl0aWNzU3RvcmUodGhpcywgdGhpcy5zdG9yYWdlKTtcclxuXHJcblxyXG5hd2FpdCB0aGlzLmFuYWx5dGljc1N0b3JlLmxvYWQoKTtcclxuXHJcblx0XHR0aGlzLnRyYWNrZXIgPVxyXG5cdFx0XHRuZXcgVHJhY2tlcihcclxuXHRcdFx0XHR0aGlzLFxyXG5cdFx0XHRcdHRoaXMuc3RvcmFnZVxyXG5cdFx0XHQpO1xyXG5cdFx0XHRhd2FpdCB0aGlzLnRyYWNrZXIuY2xlYW5VbnVzZWRGaWxlcygpO1xyXG5cdFx0XHJcblx0XHR0aGlzLnRyYWNrZXIuc3RhcnQoKTtcclxuXHJcblx0XHR0aGlzLmFkZFNldHRpbmdUYWIoXHJcblx0bmV3IEFuYWx5dGljc1NldHRpbmdUYWIoXHJcblx0XHR0aGlzLmFwcCxcclxuXHRcdHRoaXNcclxuXHQpXHJcbik7XHJcbiAgICAgICAgdGhpcy5hbmFseXRpY3MgPVxyXG5uZXcgQW5hbHl0aWNzTWFuYWdlcihcclxudGhpcy5hcHAudmF1bHQsXHJcbnRoaXNcclxuKTtcclxuICAgIFxyXG4gICAgdGhpcy5yZWdpc3RlclZpZXcoXHJcblxyXG5BTkFMWVRJQ1NfVklFVyxcclxuXHJcbihsZWFmKT0+XHJcbm5ldyBBbmFseXRpY3NWaWV3KFxyXG5sZWFmLFxyXG50aGlzXHJcbilcclxuXHJcbik7XHJcbiAgICB0aGlzLmFkZENvbW1hbmQoe1xyXG5cclxuaWQ6XCJvcGVuLWFuYWx5dGljc1wiLFxyXG5cclxubmFtZTpcIk9wZW4gQW5hbHl0aWNzIERhc2hib2FyZFwiLFxyXG5cclxuY2FsbGJhY2s6YXN5bmMoKT0+e1xyXG5cclxuXHJcbmNvbnN0IGxlYWYgPVxyXG50aGlzLmFwcC53b3Jrc3BhY2VcclxuLmdldExlYWYodHJ1ZSk7XHJcblxyXG5cclxuXHJcbmF3YWl0IGxlYWYuc2V0Vmlld1N0YXRlKHtcclxuXHJcbnR5cGU6QU5BTFlUSUNTX1ZJRVcsXHJcblxyXG5hY3RpdmU6dHJ1ZVxyXG5cclxufSk7XHJcblxyXG5cclxufVxyXG5cclxufSk7XHJcbiAgICB0aGlzLmFkZENvbW1hbmQoe1xyXG5cclxuaWQ6XCJyZWZyZXNoLWFuYWx5dGljc1wiLFxyXG5cclxubmFtZTpcIlJlZnJlc2ggQW5hbHl0aWNzIERhdGFcIixcclxuXHJcbmNhbGxiYWNrOmFzeW5jKCk9PntcclxuXHJcbmF3YWl0IHRoaXMuYW5hbHl0aWNzLnJlZnJlc2goKTtcclxuXHJcbnRoaXMuYW5hbHl0aWNzU3RvcmUgPVxyXG50aGlzLmFuYWx5dGljc1N0b3JlID8/XHJcbm5ldyBBbmFseXRpY3NTdG9yZShcclxudGhpcyxcclxudGhpcy5zdG9yYWdlXHJcbik7XHJcbmF3YWl0IHRoaXMuYW5hbHl0aWNzU3RvcmUubG9hZCgpO1xyXG5cclxudGhpcy5hcHAud29ya3NwYWNlXHJcbi5nZXRMZWF2ZXNPZlR5cGUoXCJtYXJrZG93blwiKVxyXG4uZm9yRWFjaChcclxuKGxlYWYpPT57XHJcbiAgICBcclxuICAgIGNvbnN0IHZpZXc6YW55ID0gbGVhZi52aWV3O1xyXG5cclxuICAgIGlmKHZpZXcucHJldmlld01vZGUpe1xyXG5cclxuICAgICAgICB2aWV3LnByZXZpZXdNb2RlLnJlcmVuZGVyKHRydWUpO1xyXG5cclxuICAgIH1cclxuXHJcbn1cclxuKTtcclxuXHJcbm5ldyBOb3RpY2UoXHJcblwiQW5hbHl0aWNzIHVwZGF0ZWRcIlxyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbn0pO1xyXG4gICBcclxuXHJcblxyXG4gICAgICAgIGNvbnNvbGUubG9nKFxyXG5cdFx0XHRcIlN0b3JhZ2UgaW5pdGlhbGl6ZWRcIlxyXG5cdFx0KTsgICAgXHJcblxyXG5cdFx0XHJcblxyXG5cclxuXHR9XHJcblxyXG5cclxuXHJcblx0b251bmxvYWQoKXtcclxuXHJcblx0XHRjb25zb2xlLmxvZyhcclxuXHRcdFx0XCJPcGVuIExlbnMgdW5sb2FkZWRcIlxyXG5cdFx0KTtcclxuXHJcblx0fVxyXG5cclxuXHJcbn1cclxuXHJcbiIsICJpbXBvcnQgeyBQbHVnaW4gfSBmcm9tIFwib2JzaWRpYW5cIjtcclxuXHJcbmltcG9ydCB7IEFuYWx5dGljc0RhdGEgfSBmcm9tIFwiLi4vdHlwZXNcIjtcclxuXHJcbmV4cG9ydCBjbGFzcyBTdG9yYWdlTWFuYWdlciB7XHJcblxyXG5cdHByaXZhdGUgcGx1Z2luOiBQbHVnaW47XHJcblxyXG5cdHByaXZhdGUgZGF0YTogQW5hbHl0aWNzRGF0YTtcclxuXHJcblxyXG5cdGNvbnN0cnVjdG9yKHBsdWdpbjogUGx1Z2luKXtcclxuXHJcblx0XHR0aGlzLnBsdWdpbiA9IHBsdWdpbjtcclxuXHJcblx0XHR0aGlzLmRhdGEgPSB7XHJcblx0XHRcdG5vdGVzOnt9XHJcblx0XHR9O1xyXG5cclxuXHR9XHJcblxyXG5cclxuXHRhc3luYyBsb2FkKCl7XHJcblxyXG5cclxuXHRjb25zdCBzYXZlZERhdGEgPSBhd2FpdCB0aGlzLnBsdWdpbi5sb2FkRGF0YSgpO1xyXG4gXHJcblxyXG5cdGlmKHNhdmVkRGF0YSl7XHJcblxyXG5cdFx0dGhpcy5kYXRhID0gc2F2ZWREYXRhO1xyXG5cclxuICAgICAgICBPYmplY3QudmFsdWVzKFxyXG50aGlzLmRhdGEubm90ZXNcclxuKVxyXG4uZm9yRWFjaChcclxuKG5vdGU6YW55KT0+e1xyXG5cclxuXHJcbm5vdGUucmV2aWV3Q291bnQgPVxyXG5ub3RlLnJldmlld0NvdW50XHJcbj8/XHJcbjA7XHJcblxyXG5cclxuXHJcbm5vdGUubGFzdFJldmlld2VkID1cclxubm90ZS5sYXN0UmV2aWV3ZWRcclxuPz9cclxuMDtcclxuXHJcblxyXG5cclxubm90ZS5tZW1vcnlTdHJlbmd0aCA9XHJcbm5vdGUubWVtb3J5U3RyZW5ndGhcclxuPz9cclxuMDtcclxuXHJcblxyXG5cclxufVxyXG4pO1xyXG5cclxuXHJcbmF3YWl0IHRoaXMuc2F2ZSgpO1xyXG5cclxuXHR9XHJcblx0ZWxzZXtcclxuXHJcblx0XHRhd2FpdCB0aGlzLnNhdmUoKTtcclxuXHJcblx0fVxyXG5cclxufVxyXG5cclxuXHJcblxyXG5cdGFzeW5jIHNhdmUoKXtcclxuICAgICAgICBjb25zb2xlLmxvZyhcIlNhdmluZyBhbmFseXRpY3MgZGF0YVwiKTtcclxuXHJcblx0XHRhd2FpdCB0aGlzLnBsdWdpbi5zYXZlRGF0YSh0aGlzLmRhdGEpO1xyXG5cclxuXHR9XHJcblxyXG5cclxuXHJcblx0Z2V0RGF0YSgpe1xyXG5cclxuXHRcdHJldHVybiB0aGlzLmRhdGE7XHJcblxyXG5cdH1cclxuXHJcblxyXG5cclxuXHRhc3luYyB1cGRhdGVOb3RlKHBhdGg6c3RyaW5nKXtcclxuXHJcblx0XHRpZighdGhpcy5kYXRhLm5vdGVzW3BhdGhdKXtcclxuXHJcblxyXG5cdFx0XHR0aGlzLmRhdGEubm90ZXNbcGF0aF0gPSB7XHJcblxyXG5cdFx0XHRcdHBhdGg6cGF0aCxcclxuXHJcblx0XHRcdFx0b3BlbkNvdW50OjAsXHJcblxyXG5cdFx0XHRcdHRvdGFsQWN0aXZlVGltZTowLFxyXG5cclxuXHRcdFx0XHRsYXN0T3BlbmVkOkRhdGUubm93KCksXHJcblxyXG5cdFx0XHRcdGNyZWF0ZWQ6RGF0ZS5ub3coKSxcclxuICAgICAgICAgICAgICAgIFxyXG4gICAgICAgICAgICAgICAgcmV2aWV3Q291bnQ6MCxcclxuICAgICAgICAgICAgICAgIGxhc3RSZXZpZXdlZDowLFxyXG4gICAgICAgICAgICAgICAgbWVtb3J5U3RyZW5ndGg6MFxyXG5cclxuXHRcdFx0fTtcclxuXHJcblx0XHR9XHJcblxyXG5cclxuXHRcdGF3YWl0IHRoaXMuc2F2ZSgpO1xyXG5cclxuXHR9XHJcblxyXG5cclxuXHJcbn0iLCAiaW1wb3J0IHsgQXBwLCBQbHVnaW4sIFRGaWxlLCBXb3Jrc3BhY2UgfSBmcm9tIFwib2JzaWRpYW5cIjtcclxuaW1wb3J0IHsgU3RvcmFnZU1hbmFnZXIgfSBmcm9tIFwiLi9zdG9yYWdlXCI7XHJcbmltcG9ydCBPcGVuTGVuc1BsdWdpbiBmcm9tIFwiLi4vLi4vbWFpblwiO1xyXG5pbXBvcnQgeyBBbmFseXRpY3NTdG9yZSB9IGZyb20gXCIuL0FuYWx5dGljc1N0b3JlXCI7XHJcblxyXG5leHBvcnQgY2xhc3MgVHJhY2tlciB7XHJcblxyXG5cclxuXHRwcml2YXRlIHdvcmtzcGFjZTogV29ya3NwYWNlO1xyXG5cclxuXHRwcml2YXRlIHN0b3JhZ2U6IFN0b3JhZ2VNYW5hZ2VyO1xyXG5cclxuICAgIHByaXZhdGUgY3VycmVudEZpbGU6VEZpbGV8bnVsbD1udWxsO1xyXG5cclxuXHRwcml2YXRlIHN0YXJ0VGltZTpudW1iZXI9MDtcclxuXHJcbiAgICBwcml2YXRlIHBsdWdpbjogT3BlbkxlbnNQbHVnaW47XHJcblxyXG4gICAgYXBwITpBcHA7XHJcblxyXG4gICAgXHJcblxyXG5cclxuXHRjb25zdHJ1Y3RvcihcclxuXHRcdHBsdWdpbjogT3BlbkxlbnNQbHVnaW4sXHJcblx0XHRzdG9yYWdlOiBTdG9yYWdlTWFuYWdlclxyXG5cdCl7XHJcblxyXG5cdFx0dGhpcy53b3Jrc3BhY2UgPSBwbHVnaW4uYXBwLndvcmtzcGFjZTtcclxuXHJcblx0XHR0aGlzLnN0b3JhZ2UgPSBzdG9yYWdlO1xyXG5cclxuICAgICAgICB0aGlzLnBsdWdpbiA9IHBsdWdpbjtcclxuXHJcblx0fVxyXG5cclxuXHJcblxyXG5cdHN0YXJ0KCl7XHJcblxyXG5cclxuXHRcdHRoaXMud29ya3NwYWNlLm9uKFxyXG5cdFx0XHRcImZpbGUtb3BlblwiLFxyXG5cdFx0XHRhc3luYyhmaWxlKT0+e1xyXG5cclxuXHJcblx0XHRcdFx0YXdhaXQgdGhpcy5zd2l0Y2hGaWxlKGZpbGUpO1xyXG5cclxuXHJcblx0XHRcdH1cclxuXHRcdCk7XHJcblxyXG5cclxuXHJcblx0XHRjb25zb2xlLmxvZyhcclxuXHRcdFx0XCJUcmFja2VyIHN0YXJ0ZWRcIlxyXG5cdFx0KTtcclxuXHJcblxyXG5cdH1cclxuXHJcblxyXG5cclxuXHRhc3luYyBzd2l0Y2hGaWxlKGZpbGU6VEZpbGV8bnVsbCl7XHJcblxyXG5cclxuXHRcdC8vIFx1NEZERFx1NUI1OFx1NEUwQVx1NEUwMFx1NEUyQVx1NjU4N1x1NEVGNlx1OTYwNVx1OEJGQlx1NjVGNlx1OTVGNFxyXG5cclxuXHRcdGF3YWl0IHRoaXMuc2F2ZUN1cnJlbnRUaW1lKCk7XHJcblxyXG5cclxuXHJcblx0XHRpZihcclxuXHRcdFx0ZmlsZSAmJlxyXG5cdFx0XHRmaWxlLmV4dGVuc2lvbj09PVwibWRcIlxyXG5cdFx0KXtcclxuXHJcblxyXG5cdFx0XHRhd2FpdCB0aGlzLm9wZW5GaWxlKGZpbGUpO1xyXG5cclxuXHJcblx0XHR9XHJcblxyXG5cclxuXHJcblx0fVxyXG5cclxuXHJcblxyXG5cdGFzeW5jIG9wZW5GaWxlKGZpbGU6VEZpbGUpe1xyXG5cclxuXHJcblx0XHRjb25zdCBkYXRhPVxyXG5cdFx0XHR0aGlzLnN0b3JhZ2UuZ2V0RGF0YSgpO1xyXG5cclxuXHJcblxyXG5cdFx0Y29uc3QgcGF0aD1maWxlLnBhdGg7XHJcblxyXG5cclxuXHJcblx0XHRpZighZGF0YS5ub3Rlc1twYXRoXSl7XHJcblxyXG5cclxuXHRcdFx0ZGF0YS5ub3Rlc1twYXRoXT17XHJcblxyXG5cdFx0XHRcdHBhdGgsXHJcblxyXG5cdFx0XHRcdG9wZW5Db3VudDowLFxyXG5cclxuXHRcdFx0XHR0b3RhbEFjdGl2ZVRpbWU6MCxcclxuXHJcblx0XHRcdFx0bGFzdE9wZW5lZDpEYXRlLm5vdygpLFxyXG5cclxuXHRcdFx0XHRjcmVhdGVkOkRhdGUubm93KClcclxuXHJcblx0XHRcdH07XHJcblxyXG5cclxuXHRcdH1cclxuXHJcblxyXG5cclxuXHRcdGRhdGEubm90ZXNbcGF0aF0ub3BlbkNvdW50Kys7XHJcblxyXG5cdFx0ZGF0YS5ub3Rlc1twYXRoXS5sYXN0T3BlbmVkPVxyXG5cdFx0XHREYXRlLm5vdygpO1xyXG5cclxuXHJcblxyXG5cdFx0dGhpcy5jdXJyZW50RmlsZT1maWxlO1xyXG5cclxuXHRcdHRoaXMuc3RhcnRUaW1lPURhdGUubm93KCk7XHJcblxyXG5cclxuXHJcblx0XHRhd2FpdCB0aGlzLnN0b3JhZ2Uuc2F2ZSgpO1xyXG5cclxuXHJcblx0XHRjb25zb2xlLmxvZyhcclxuXHRcdFx0XCJUcmFja2luZ1wiLFxyXG5cdFx0XHRwYXRoXHJcblx0XHQpO1xyXG5cclxuXHJcblx0fVxyXG5cclxucHJpdmF0ZSBhc3luYyB1cGRhdGVSZXZpZXdEYXRhKFxyXG5wYXRoOnN0cmluZyxcclxuZHVyYXRpb246bnVtYmVyXHJcbil7XHJcblxyXG5cclxuY29uc3QgZGF0YSA9XHJcbnRoaXMuc3RvcmFnZS5nZXREYXRhKCk7XHJcblxyXG5cclxuXHJcbmNvbnN0IG5vdGUgPVxyXG5kYXRhLm5vdGVzW3BhdGhdO1xyXG5cclxuXHJcblxyXG5pZighbm90ZSl7XHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5cclxuXHJcbi8vIFx1NUMwRlx1NEU4RTVcdTUyMDZcdTk0OUZcdTRFMERcdTdCOTdcdTVCNjZcdTRFNjBcclxuXHJcbmlmKGR1cmF0aW9uIDwgMzAwKXtcclxuXHJcbnJldHVybjtcclxuXHJcbn1cclxuXHJcblxyXG5cclxuLy8gXHU2NzAwXHU1OTI3XHU2NzA5XHU2NTQ4XHU2NUY2XHU5NUY0NjBcdTUyMDZcdTk0OUZcclxuXHJcbmNvbnN0IGVmZmVjdGl2ZVRpbWUgPVxyXG5NYXRoLm1pbihcclxuZHVyYXRpb24sXHJcbjM2MDBcclxuKTtcclxuXHJcblxyXG5cclxuY29uc3QgcmV2aWV3R2FpbiA9XHJcbk1hdGgubWluKFxyXG5lZmZlY3RpdmVUaW1lIC8gNjAwLFxyXG4xXHJcbik7XHJcblxyXG5cclxuXHJcbm5vdGUucmV2aWV3Q291bnQgPVxyXG4obm90ZS5yZXZpZXdDb3VudCA/PyAwKVxyXG4rXHJcbjE7XHJcblxyXG5cclxuXHJcbm5vdGUubGFzdFJldmlld2VkID1cclxuRGF0ZS5ub3coKTtcclxuXHJcblxyXG5cclxubm90ZS5tZW1vcnlTdHJlbmd0aCA9XHJcbihub3RlLm1lbW9yeVN0cmVuZ3RoID8/IDApXHJcbitcclxucmV2aWV3R2FpbiAqIDEwO1xyXG5cclxuXHJcblxyXG5hd2FpdCB0aGlzLnN0b3JhZ2Uuc2F2ZSgpO1xyXG5cclxuXHJcbn1cclxuXHJcblx0YXN5bmMgc2F2ZUN1cnJlbnRUaW1lKCl7XHJcblxyXG5cclxuXHRcdGlmKFxyXG5cdFx0XHQhdGhpcy5jdXJyZW50RmlsZSB8fFxyXG5cdFx0XHR0aGlzLnN0YXJ0VGltZT09PTBcclxuXHRcdCl7XHJcblxyXG5cdFx0XHRyZXR1cm47XHJcblxyXG5cdFx0fVxyXG5cclxuXHJcblxyXG5cdFx0Y29uc3QgZHVyYXRpb249XHJcblx0XHRcdE1hdGguZmxvb3IoXHJcblx0XHRcdFx0KERhdGUubm93KCktdGhpcy5zdGFydFRpbWUpXHJcblx0XHRcdFx0LzEwMDBcclxuXHRcdFx0KTtcclxuICAgICAgICBjb25zdCBtaW51dGVzID1cclxuICAgICAgICBkdXJhdGlvbiAvIDYwO1xyXG5cclxuXHJcblx0XHRjb25zdCBkYXRhPVxyXG5cdFx0XHR0aGlzLnN0b3JhZ2UuZ2V0RGF0YSgpO1xyXG5cclxuXHJcblxyXG5cdFx0Y29uc3QgcGF0aD1cclxuXHRcdFx0dGhpcy5jdXJyZW50RmlsZS5wYXRoO1xyXG5cclxuXHJcblxyXG5cdFx0aWYoZGF0YS5ub3Rlc1twYXRoXSl7XHJcblxyXG5cclxuXHRcdFx0ZGF0YS5ub3Rlc1twYXRoXVxyXG5cdFx0XHQudG90YWxBY3RpdmVUaW1lICs9IGR1cmF0aW9uO1xyXG5cclxuaWYoXHJcbm1pbnV0ZXMgPj01XHJcbil7XHJcblxyXG5cclxuY29uc3Qgbm90ZSA9XHJcbmRhdGEubm90ZXNbcGF0aF07XHJcblxyXG5cclxuXHJcbm5vdGUucmV2aWV3Q291bnQgPVxyXG4obm90ZS5yZXZpZXdDb3VudCA/PyAwKSsxO1xyXG5cclxuXHJcblxyXG5ub3RlLmxhc3RSZXZpZXdlZCA9XHJcbkRhdGUubm93KCk7XHJcblxyXG5cclxuXHJcbm5vdGUubWVtb3J5U3RyZW5ndGggPVxyXG50aGlzLmNhbGN1bGF0ZU1lbW9yeVN0cmVuZ3RoKFxyXG5ub3RlXHJcbik7XHJcblxyXG5cclxufVxyXG5cclxuICAgICAgICAgICAgYXdhaXQgdGhpcy51cGRhdGVSZXZpZXdEYXRhKHBhdGgsIGR1cmF0aW9uICk7XHJcblxyXG5cdFx0XHRhd2FpdCB0aGlzLnN0b3JhZ2Uuc2F2ZSgpO1xyXG5cclxuXHJcblx0XHR9XHJcblxyXG5cclxuXHJcblx0XHR0aGlzLnN0YXJ0VGltZT1EYXRlLm5vdygpO1xyXG5cclxuXHJcblx0fVxyXG5hc3luYyBjbGVhblVudXNlZEZpbGVzKCl7XHJcblxyXG5jb25zdCBhY3Rpdml0eSA9XHJcbnRoaXMucGx1Z2luLnNldHRpbmdzLmFjdGl2aXR5RGF0YTtcclxuXHJcblxyXG5pZighYWN0aXZpdHkpXHJcbnJldHVybjtcclxuXHJcblxyXG5cclxuY29uc3QgZmlsZXMgPVxyXG5uZXcgU2V0KFxyXG50aGlzLnBsdWdpbi5hcHAudmF1bHRcclxuLmdldE1hcmtkb3duRmlsZXMoKVxyXG4ubWFwKFxyXG5maWxlPT5maWxlLnBhdGhcclxuKVxyXG4pO1xyXG5cclxuXHJcblxyXG5PYmplY3Qua2V5cyhhY3Rpdml0eSlcclxuLmZvckVhY2goXHJcbihwYXRoKT0+e1xyXG5cclxuXHJcbmlmKFxyXG4hZmlsZXMuaGFzKHBhdGgpXHJcbil7XHJcblxyXG5kZWxldGUgYWN0aXZpdHlbcGF0aF07XHJcblxyXG59XHJcblxyXG5cclxufSk7XHJcblxyXG5cclxuYXdhaXQgdGhpcy5wbHVnaW4uc2F2ZVNldHRpbmdzKCk7XHJcblxyXG5cclxufVxyXG5cclxucHJpdmF0ZSBjYWxjdWxhdGVNZW1vcnlTdHJlbmd0aChcclxubm90ZTphbnlcclxuKXtcclxuXHJcblxyXG5yZXR1cm4gTWF0aC5taW4oXHJcblxyXG4xMDAsXHJcblxyXG5cclxuKG5vdGUub3BlbkNvdW50ID8/IDApXHJcbipcclxuMlxyXG5cclxuK1xyXG5cclxuKG5vdGUucmV2aWV3Q291bnQgPz8gMClcclxuKlxyXG4xMFxyXG5cclxuK1xyXG5cclxuKFxyXG5ub3RlLnRvdGFsQWN0aXZlVGltZVxyXG4vXHJcbjM2MDBcclxuKVxyXG5cclxuKTtcclxuXHJcbn1cclxufSIsICJpbXBvcnQgeyBBcHAsIFBsdWdpblNldHRpbmdUYWIsIFNldHRpbmcgfSBmcm9tIFwib2JzaWRpYW5cIjtcclxuaW1wb3J0IE9wZW5MZW5zUGx1Z2luIGZyb20gXCIuLi8uLi9tYWluXCJcclxuXHJcbmV4cG9ydCBjbGFzcyBBbmFseXRpY3NTZXR0aW5nVGFiIGV4dGVuZHMgUGx1Z2luU2V0dGluZ1RhYiB7XHJcblxyXG5cclxuXHRwbHVnaW4hOk9wZW5MZW5zUGx1Z2luO1xyXG4gICAgXHJcbiAgICBhbmFseXRpY3NTY29wZSE6XHJcbiAgICBcInZhdWx0XCIgfCBcImN1c3RvbVwiO1xyXG5cclxuXHJcbiAgICBhbmFseXRpY3NQYXRocyE6c3RyaW5nW107XHJcblxyXG5cclxuXHJcblx0Y29uc3RydWN0b3IoXHJcblx0XHRhcHA6QXBwLFxyXG5cdFx0cGx1Z2luOk9wZW5MZW5zUGx1Z2luXHJcblx0KXtcclxuXHJcblx0XHRzdXBlcihhcHAscGx1Z2luKTtcclxuXHJcblx0XHR0aGlzLnBsdWdpbj1wbHVnaW47XHJcblxyXG5cdH1cclxuXHJcblxyXG5cclxuXHRkaXNwbGF5KCl7XHJcblxyXG5cclxuXHRcdGNvbnN0IHtjb250YWluZXJFbH09dGhpcztcclxuXHJcblxyXG5cdFx0Y29udGFpbmVyRWwuZW1wdHkoKTtcclxuXHJcblxyXG4gICAgICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKVxyXG4uc2V0TmFtZShcIkFuYWx5dGljcyBTY29wZVwiKVxyXG4uc2V0RGVzYyhcclxuXCJDaG9vc2Ugd2hpY2ggZmlsZXMgYXJlIGluY2x1ZGVkIGluIGtub3dsZWRnZSBhY3Rpdml0eSBhbmFseXNpcy5cIlxyXG4pO1xyXG5cclxuICAgICAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbClcclxuLnNldE5hbWUoXCJTY29wZSBUeXBlXCIpXHJcbi5hZGREcm9wZG93bihcclxuZHJvcGRvd249PntcclxuXHJcblxyXG5kcm9wZG93blxyXG4uYWRkT3B0aW9uKFxyXG5cInZhdWx0XCIsXHJcblwiRW50aXJlIFZhdWx0XCJcclxuKVxyXG5cclxuLmFkZE9wdGlvbihcclxuXCJjdXN0b21cIixcclxuXCJDdXN0b20gUGF0aHNcIlxyXG4pXHJcblxyXG4uc2V0VmFsdWUoXHJcbnRoaXMuYW5hbHl0aWNzU2NvcGVcclxuKVxyXG5cclxuXHJcbi5vbkNoYW5nZShcclxuYXN5bmModmFsdWUpPT57XHJcblxyXG5cclxudGhpcy5hbmFseXRpY3NTY29wZSA9XHJcbnZhbHVlIGFzIFwidmF1bHRcIiB8IFwiY3VzdG9tXCI7XHJcblxyXG5cclxuYXdhaXQgdGhpcy5wbHVnaW4uc2F2ZVNldHRpbmdzKCk7XHJcblxyXG5cclxudGhpcy5kaXNwbGF5KCk7XHJcblxyXG5cclxufVxyXG4pO1xyXG5cclxuXHJcbn1cclxuKTtcclxuICAgIGlmKFxyXG50aGlzLmFuYWx5dGljc1Njb3BlPT09XCJjdXN0b21cIlxyXG4pe1xyXG5cclxubmV3IFNldHRpbmcoY29udGFpbmVyRWwpXHJcbi5zZXROYW1lKFwiQW5hbHl0aWNzIFBhdGhzXCIpXHJcbi5zZXREZXNjKFxyXG5cIkVudGVyIHJlbGF0aXZlIHBhdGhzIHNlcGFyYXRlZCBieSBjb21tYXMuXCJcclxuKVxyXG5cclxuLmFkZFRleHRBcmVhKFxyXG50ZXh0PT57XHJcblxyXG5cclxudGV4dFxyXG4uc2V0UGxhY2Vob2xkZXIoXHJcblwiMDEgS25vd2xlZGdlXFxuMDIgUHJvamVjdHMvZGVtby5tZFwiXHJcbilcclxuXHJcbi5zZXRWYWx1ZShcclxudGhpcy5hbmFseXRpY3NQYXRocy5qb2luKFwiXFxuXCIpXHJcbilcclxuXHJcblxyXG4ub25DaGFuZ2UoXHJcbmFzeW5jKHZhbHVlKT0+e1xyXG5cclxuXHJcbnRoaXMuYW5hbHl0aWNzUGF0aHMgPVxyXG52YWx1ZVxyXG4uc3BsaXQoXCJcXG5cIilcclxuLm1hcChcclxucD0+cC50cmltKClcclxuKVxyXG4uZmlsdGVyKFxyXG5wPT5wLmxlbmd0aD4wXHJcbik7XHJcblxyXG5cclxuYXdhaXQgdGhpcy5wbHVnaW4uc2F2ZVNldHRpbmdzKCk7XHJcblxyXG5cclxufVxyXG4pO1xyXG5cclxuXHJcbn1cclxuKTtcclxuXHJcbn1cclxuXHRcdGNvbnRhaW5lckVsLmNyZWF0ZUVsKFxyXG5cdFx0XHRcImgyXCIsXHJcblx0XHRcdHtcclxuXHRcdFx0XHR0ZXh0OlwiS25vd2xlZGdlIEFuYWx5dGljcyBTZXR0aW5nc1wiXHJcblx0XHRcdH1cclxuXHRcdCk7XHJcblxyXG5cclxuXHJcblx0XHRuZXcgU2V0dGluZyhjb250YWluZXJFbClcclxuXHJcblx0XHQuc2V0TmFtZShcclxuXHRcdFx0XCJFbmFibGUgVHJhY2tpbmdcIlxyXG5cdFx0KVxyXG5cclxuXHRcdC5zZXREZXNjKFxyXG5cdFx0XHRcIlRyYWNrIG5vdGUgYWN0aXZpdHlcIlxyXG5cdFx0KVxyXG5cclxuXHRcdC5hZGRUb2dnbGUodG9nZ2xlPT5cclxuXHJcblx0XHRcdHRvZ2dsZVxyXG5cclxuXHRcdFx0LnNldFZhbHVlKFxyXG5cdFx0XHRcdHRoaXMucGx1Z2luLnNldHRpbmdzLnRyYWNraW5nRW5hYmxlZFxyXG5cdFx0XHQpXHJcblxyXG5cdFx0XHQub25DaGFuZ2UoYXN5bmModmFsdWUpPT57XHJcblxyXG5cclxuXHRcdFx0XHR0aGlzLnBsdWdpbi5zZXR0aW5ncy50cmFja2luZ0VuYWJsZWQ9dmFsdWU7XHJcblxyXG5cclxuXHRcdFx0XHRhd2FpdCB0aGlzLnBsdWdpbi5zYXZlU2V0dGluZ3MoKTtcclxuXHJcblxyXG5cdFx0XHR9KVxyXG5cclxuXHRcdCk7XHJcblxyXG5cclxuXHJcblx0XHRuZXcgU2V0dGluZyhjb250YWluZXJFbClcclxuXHJcblx0XHQuc2V0TmFtZShcclxuXHRcdFx0XCJUcmFjayBSZWFkaW5nIFRpbWVcIlxyXG5cdFx0KVxyXG5cclxuXHRcdC5zZXREZXNjKFxyXG5cdFx0XHRcIk1lYXN1cmUgYWN0aXZlIHJlYWRpbmcgZHVyYXRpb25cIlxyXG5cdFx0KVxyXG5cclxuXHRcdC5hZGRUb2dnbGUodG9nZ2xlPT5cclxuXHJcblx0XHRcdHRvZ2dsZVxyXG5cclxuXHRcdFx0LnNldFZhbHVlKFxyXG5cdFx0XHRcdHRoaXMucGx1Z2luLnNldHRpbmdzLnRyYWNrUmVhZGluZ1RpbWVcclxuXHRcdFx0KVxyXG5cclxuXHRcdFx0Lm9uQ2hhbmdlKGFzeW5jKHZhbHVlKT0+e1xyXG5cclxuXHJcblx0XHRcdFx0dGhpcy5wbHVnaW4uc2V0dGluZ3MudHJhY2tSZWFkaW5nVGltZT12YWx1ZTtcclxuXHJcblxyXG5cdFx0XHRcdGF3YWl0IHRoaXMucGx1Z2luLnNhdmVTZXR0aW5ncygpO1xyXG5cclxuXHJcblx0XHRcdH0pXHJcblxyXG5cdFx0KTtcclxuXHJcblxyXG5cdH1cclxuXHJcbn1cclxuXHJcbmV4cG9ydCB0eXBlIEFuYWx5dGljc1Njb3BlID1cclxuICAgIFwidmF1bHRcIlxyXG4gICAgfFxyXG4gICAgXCJjdXN0b21cIjtcclxuXHJcblxyXG5leHBvcnQgaW50ZXJmYWNlIE9wZW5MZW5zU2V0dGluZ3Mge1xyXG5cclxuXHJcbiAgICBhbmFseXRpY3NTY29wZTpBbmFseXRpY3NTY29wZTtcclxuXHJcblxyXG4gICAgYW5hbHl0aWNzUGF0aHM6c3RyaW5nW107XHJcblxyXG5cclxufSIsICJpbXBvcnQge1xyXG4gICAgRmlsZUFjdGl2aXR5XHJcbn1cclxuZnJvbSBcIi4vQW5hbHl0aWNzU3RvcmVcIjtcclxuXHJcblxyXG5cclxuZXhwb3J0IGludGVyZmFjZSBGb3JnZXR0aW5nSXRlbSB7XHJcblxyXG5cclxuICAgIHRpdGxlOnN0cmluZztcclxuXHJcblxyXG4gICAgcGF0aDpzdHJpbmc7XHJcblxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIFx1OTA1N1x1NUZEOFx1OThDRVx1OTY2OVxyXG4gICAgICpcclxuICAgICAqIDAtMTAwXHJcbiAgICAgKlxyXG4gICAgICogXHU4RDhBXHU5QUQ4XHU4ODY4XHU3OTNBXHU4RDhBXHU1QkI5XHU2NjEzXHU5MDU3XHU1RkQ4XHJcbiAgICAgKi9cclxuICAgIGZvcmdldHRpbmdTY29yZTpudW1iZXI7XHJcblxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIFx1NjcwMFx1OEZEMVx1NEUwMFx1NkIyMVx1NTkwRFx1NEU2MFx1NjVGNlx1OTVGNFxyXG4gICAgICovXHJcbiAgICBsYXN0UmV2aWV3ZWQ6bnVtYmVyO1xyXG5cclxuXHJcblxyXG4gICAgLyoqXHJcbiAgICAgKiBcdTY3MDBcdThGRDFcdTYyNTNcdTVGMDBcdTY1RjZcdTk1RjRcclxuICAgICAqL1xyXG4gICAgbGFzdE9wZW5lZDpudW1iZXI7XHJcblxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIFx1NjI1M1x1NUYwMFx1NkIyMVx1NjU3MFxyXG4gICAgICovXHJcbiAgICBvcGVuQ291bnQ6bnVtYmVyO1xyXG5cclxuXHJcblxyXG4gICAgLyoqXHJcbiAgICAgKiBcdTYwM0JcdTUwNUNcdTc1NTlcdTY1RjZcdTk1RjRcclxuICAgICAqXHJcbiAgICAgKiBcdTc5RDJcclxuICAgICAqL1xyXG4gICAgc3RheVRpbWU6bnVtYmVyO1xyXG5cclxuXHJcblxyXG4gICAgLyoqXHJcbiAgICAgKiBcdThERERcdTc5QkJcdTRFMEFcdTZCMjFcdTU5MERcdTRFNjBcdTU5MUFcdTVDMTFcdTU5MjlcclxuICAgICAqL1xyXG4gICAgZGF5c1NpbmNlUmV2aWV3Om51bWJlcjtcclxuXHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogXHU1RjUzXHU1MjREXHU4QkIwXHU1RkM2XHU1RjNBXHU1RUE2XHJcbiAgICAgKi9cclxuICAgIG1lbW9yeVN0cmVuZ3RoOm51bWJlcjtcclxuXHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogXHU2NzA5XHU2NTQ4XHU1OTBEXHU0RTYwXHU2QjIxXHU2NTcwXHJcbiAgICAgKi9cclxuICAgIHJldmlld0NvdW50Om51bWJlcjtcclxuXHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogXHU1MTdDXHU1QkI5IEhlYXRtYXAgXHU3Njg0IG1hc3RlcnkgXHU1QjU3XHU2QkI1XHJcbiAgICAgKi9cclxuICAgIG1hc3Rlcnk6bnVtYmVyO1xyXG5cclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcbmV4cG9ydCBjbGFzcyBGb3JnZXR0aW5nQ2FsY3VsYXRvciB7XHJcblxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqXHJcbiAgICAgKiBcdTY4MzlcdTYzNkVcdTg4NENcdTRFM0FcdTY1NzBcdTYzNkVcdThCQTFcdTdCOTdcdTkwNTdcdTVGRDhcdTk4Q0VcdTk2NjlcclxuICAgICAqXHJcbiAgICAgKi9cclxuICAgIGNhbGN1bGF0ZShcclxuICAgICAgICBhY3Rpdml0aWVzOkZpbGVBY3Rpdml0eVtdXHJcbiAgICApOkZvcmdldHRpbmdJdGVtW117XHJcblxyXG5cclxuXHJcbiAgICAgICAgcmV0dXJuIGFjdGl2aXRpZXMubWFwKFxyXG4gICAgICAgICAgICBhY3Rpdml0eT0+e1xyXG5cclxuXHJcbiAgICAgICAgICAgICAgICBjb25zdCBub3cgPVxyXG4gICAgICAgICAgICAgICAgRGF0ZS5ub3coKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIC8qKlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1NjcwMFx1OEZEMVx1NEUwMFx1NkIyMVx1NjcwOVx1NjU0OFx1NUI2Nlx1NEU2MFx1NjVGNlx1OTVGNFxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1NEYxOFx1NTE0ODpcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBsYXN0UmV2aWV3ZWRcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBcdTUxNzZcdTZCMjE6XHJcbiAgICAgICAgICAgICAgICAgKlxyXG4gICAgICAgICAgICAgICAgICogbGFzdE9wZW5lZFxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqL1xyXG4gICAgICAgICAgICAgICAgY29uc3QgbGFzdFJldmlld2VkID1cclxuICAgICAgICAgICAgICAgIGFjdGl2aXR5Lmxhc3RSZXZpZXdlZFxyXG4gICAgICAgICAgICAgICAgPz9cclxuICAgICAgICAgICAgICAgIGFjdGl2aXR5Lmxhc3RPcGVuZWRcclxuICAgICAgICAgICAgICAgID8/XHJcbiAgICAgICAgICAgICAgICBhY3Rpdml0eS5jcmVhdGVkO1xyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgY29uc3QgZGF5c1NpbmNlUmV2aWV3ID1cclxuICAgICAgICAgICAgICAgIE1hdGgubWF4KFxyXG4gICAgICAgICAgICAgICAgICAgIDAsXHJcbiAgICAgICAgICAgICAgICAgICAgKFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBub3ctbGFzdFJldmlld2VkXHJcbiAgICAgICAgICAgICAgICAgICAgKVxyXG4gICAgICAgICAgICAgICAgICAgIC9cclxuICAgICAgICAgICAgICAgICAgICA4NjQwMDAwMFxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIC8qKlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1OEJBMVx1N0I5N1x1OEJCMFx1NUZDNlx1NUYzQVx1NUVBNlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1Njc2NVx1NkU5MDpcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBcdTYyNTNcdTVGMDBcdTZCMjFcdTY1NzBcclxuICAgICAgICAgICAgICAgICAqIFx1OTYwNVx1OEJGQlx1NjVGNlx1OTVGNFxyXG4gICAgICAgICAgICAgICAgICogXHU2NzA5XHU2NTQ4XHU1OTBEXHU0RTYwXHU2QjIxXHU2NTcwXHJcbiAgICAgICAgICAgICAgICAgKlxyXG4gICAgICAgICAgICAgICAgICovXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IG9wZW5TdHJlbmd0aCA9XHJcbiAgICAgICAgICAgICAgICBNYXRoLm1pbihcclxuICAgICAgICAgICAgICAgICAgICBhY3Rpdml0eS5vcGVuQ291bnQgKiAwLjIsXHJcbiAgICAgICAgICAgICAgICAgICAgNVxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IHRpbWVTdHJlbmd0aCA9XHJcbiAgICAgICAgICAgICAgICBNYXRoLm1pbihcclxuICAgICAgICAgICAgICAgICAgICAoXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGFjdGl2aXR5LnRvdGFsQWN0aXZlVGltZVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAvXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDM2MDBcclxuICAgICAgICAgICAgICAgICAgICApXHJcbiAgICAgICAgICAgICAgICAgICAgKlxyXG4gICAgICAgICAgICAgICAgICAgIDAuNSxcclxuICAgICAgICAgICAgICAgICAgICAxMFxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IHJldmlld1N0cmVuZ3RoID1cclxuICAgICAgICAgICAgICAgIE1hdGgubWluKFxyXG4gICAgICAgICAgICAgICAgICAgIChcclxuICAgICAgICAgICAgICAgICAgICAgICAgYWN0aXZpdHkucmV2aWV3Q291bnRcclxuICAgICAgICAgICAgICAgICAgICAgICAgPz9cclxuICAgICAgICAgICAgICAgICAgICAgICAgMFxyXG4gICAgICAgICAgICAgICAgICAgIClcclxuICAgICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgICAgMixcclxuICAgICAgICAgICAgICAgICAgICAyMFxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIC8qKlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1NjcwMFx1N0VDOFx1OEJCMFx1NUZDNlx1NUYzQVx1NUVBNlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1ODMwM1x1NTZGNDpcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiAxLTMwXHJcbiAgICAgICAgICAgICAgICAgKlxyXG4gICAgICAgICAgICAgICAgICovXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IG1lbW9yeVN0cmVuZ3RoID1cclxuICAgICAgICAgICAgICAgIE1hdGgubWluKFxyXG4gICAgICAgICAgICAgICAgICAgIDFcclxuICAgICAgICAgICAgICAgICAgICArXHJcbiAgICAgICAgICAgICAgICAgICAgb3BlblN0cmVuZ3RoXHJcbiAgICAgICAgICAgICAgICAgICAgK1xyXG4gICAgICAgICAgICAgICAgICAgIHRpbWVTdHJlbmd0aFxyXG4gICAgICAgICAgICAgICAgICAgICtcclxuICAgICAgICAgICAgICAgICAgICByZXZpZXdTdHJlbmd0aCxcclxuICAgICAgICAgICAgICAgICAgICAzMFxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIC8qKlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1ODI3RVx1NUJCRVx1NkQ2OVx1NjVBRlx1OTA1N1x1NUZEOFx1NjZGMlx1N0VCRlx1NTNDMlx1NjU3MFxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFNcdThEOEFcdTU5MjdcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBcdTkwNTdcdTVGRDhcdThEOEFcdTYxNjJcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKi9cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgY29uc3QgZGVjYXlDb25zdGFudCA9XHJcbiAgICAgICAgICAgICAgICB0aGlzLmNhbGN1bGF0ZURlY2F5Q29uc3RhbnQoXHJcbiAgICAgICAgICAgICAgICAgICAgbWVtb3J5U3RyZW5ndGhcclxuICAgICAgICAgICAgICAgICk7XHJcblxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICAvKipcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBcdTVGNTNcdTUyNERcdThCQjBcdTVGQzZcdTRGRERcdTc1NTlcdTczODdcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBSPWVeKC10L1MpXHJcbiAgICAgICAgICAgICAgICAgKlxyXG4gICAgICAgICAgICAgICAgICovXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IHJldGVudGlvbiA9XHJcbiAgICAgICAgICAgICAgICBNYXRoLmV4cChcclxuICAgICAgICAgICAgICAgICAgICAtXHJcbiAgICAgICAgICAgICAgICAgICAgZGF5c1NpbmNlUmV2aWV3XHJcbiAgICAgICAgICAgICAgICAgICAgL1xyXG4gICAgICAgICAgICAgICAgICAgIGRlY2F5Q29uc3RhbnRcclxuICAgICAgICAgICAgICAgICk7XHJcblxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICAvKipcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKiBcdThGNkNcdTYzNjJcdTRFM0FcdTkwNTdcdTVGRDhcdTk4Q0VcdTk2NjlcclxuICAgICAgICAgICAgICAgICAqXHJcbiAgICAgICAgICAgICAgICAgKi9cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgbGV0IGZvcmdldHRpbmdTY29yZSA9XHJcbiAgICAgICAgICAgICAgICAoXHJcbiAgICAgICAgICAgICAgICAgICAgMS1yZXRlbnRpb25cclxuICAgICAgICAgICAgICAgIClcclxuICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgIDEwMDtcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgIC8qKlxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqIFx1OTU3Rlx1NjcxRlx1NjcyQVx1NjNBNVx1ODlFNlx1OTg5RFx1NTkxNlx1OThDRVx1OTY2OVxyXG4gICAgICAgICAgICAgICAgICpcclxuICAgICAgICAgICAgICAgICAqL1xyXG5cclxuXHJcbiAgICAgICAgICAgICAgICBpZihcclxuICAgICAgICAgICAgICAgICAgICBkYXlzU2luY2VSZXZpZXdcclxuICAgICAgICAgICAgICAgICAgICA+XHJcbiAgICAgICAgICAgICAgICAgICAgMTgwXHJcbiAgICAgICAgICAgICAgICApe1xyXG5cclxuICAgICAgICAgICAgICAgICAgICBmb3JnZXR0aW5nU2NvcmUgKz0xMDtcclxuXHJcbiAgICAgICAgICAgICAgICB9XHJcblxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICBmb3JnZXR0aW5nU2NvcmUgPVxyXG4gICAgICAgICAgICAgICAgTWF0aC5tYXgoXHJcbiAgICAgICAgICAgICAgICAgICAgMCxcclxuICAgICAgICAgICAgICAgICAgICBNYXRoLm1pbihcclxuICAgICAgICAgICAgICAgICAgICAgICAgMTAwLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBmb3JnZXR0aW5nU2NvcmVcclxuICAgICAgICAgICAgICAgICAgICApXHJcbiAgICAgICAgICAgICAgICApO1xyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIHRpdGxlOlxyXG4gICAgICAgICAgICAgICAgICAgIGFjdGl2aXR5LnBhdGhcclxuICAgICAgICAgICAgICAgICAgICAuc3BsaXQoXCIvXCIpXHJcbiAgICAgICAgICAgICAgICAgICAgLnBvcCgpXHJcbiAgICAgICAgICAgICAgICAgICAgPz9cclxuICAgICAgICAgICAgICAgICAgICBhY3Rpdml0eS5wYXRoLFxyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIHBhdGg6XHJcbiAgICAgICAgICAgICAgICAgICAgYWN0aXZpdHkucGF0aCxcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgICAgICBmb3JnZXR0aW5nU2NvcmU6XHJcbiAgICAgICAgICAgICAgICAgICAgTWF0aC5yb3VuZChcclxuICAgICAgICAgICAgICAgICAgICAgICAgZm9yZ2V0dGluZ1Njb3JlXHJcbiAgICAgICAgICAgICAgICAgICAgKSxcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgICAgICBsYXN0UmV2aWV3ZWQsXHJcblxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgbGFzdE9wZW5lZDpcclxuICAgICAgICAgICAgICAgICAgICBhY3Rpdml0eS5sYXN0T3BlbmVkLFxyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIG9wZW5Db3VudDpcclxuICAgICAgICAgICAgICAgICAgICBhY3Rpdml0eS5vcGVuQ291bnQsXHJcblxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgc3RheVRpbWU6XHJcbiAgICAgICAgICAgICAgICAgICAgYWN0aXZpdHkudG90YWxBY3RpdmVUaW1lLFxyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIGRheXNTaW5jZVJldmlldzpcclxuICAgICAgICAgICAgICAgICAgICBOdW1iZXIoXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGRheXNTaW5jZVJldmlldy50b0ZpeGVkKDEpXHJcbiAgICAgICAgICAgICAgICAgICAgKSxcclxuXHJcblxyXG5cclxuICAgICAgICAgICAgICAgICAgICBtZW1vcnlTdHJlbmd0aDpcclxuICAgICAgICAgICAgICAgICAgICBOdW1iZXIoXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIG1lbW9yeVN0cmVuZ3RoLnRvRml4ZWQoMSlcclxuICAgICAgICAgICAgICAgICAgICApLFxyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIHJldmlld0NvdW50OlxyXG4gICAgICAgICAgICAgICAgICAgIGFjdGl2aXR5LnJldmlld0NvdW50XHJcbiAgICAgICAgICAgICAgICAgICAgPz9cclxuICAgICAgICAgICAgICAgICAgICAwLFxyXG5cclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIG1hc3Rlcnk6MFxyXG5cclxuXHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICApXHJcblxyXG4gICAgICAgIC5zb3J0KFxyXG4gICAgICAgICAgICAoYSxiKT0+XHJcbiAgICAgICAgICAgIGIuZm9yZ2V0dGluZ1Njb3JlXHJcbiAgICAgICAgICAgIC1cclxuICAgICAgICAgICAgYS5mb3JnZXR0aW5nU2NvcmVcclxuICAgICAgICApO1xyXG5cclxuXHJcblxyXG4gICAgfVxyXG5cclxuXHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICpcclxuICAgICAqIFx1NjgzOVx1NjM2RVx1OEJCMFx1NUZDNlx1NUYzQVx1NUVBNlx1OEJBMVx1N0I5N1x1OTA1N1x1NUZEOFx1OTAxRlx1NUVBNlxyXG4gICAgICpcclxuICAgICAqXHJcbiAgICAgKiBcdTU3RkFcdTc4NDA6XHJcbiAgICAgKlxyXG4gICAgICogUz03XHU1OTI5XHJcbiAgICAgKlxyXG4gICAgICogXHU1RjNBXHU1RUE2XHU4RDhBXHU5QUQ4XHU4RDhBXHU2MTYyXHJcbiAgICAgKlxyXG4gICAgICovXHJcblxyXG5cclxuICAgIHByaXZhdGUgY2FsY3VsYXRlRGVjYXlDb25zdGFudChcclxuICAgICAgICBtZW1vcnlTdHJlbmd0aDpudW1iZXJcclxuICAgICl7XHJcblxyXG5cclxuICAgICAgICByZXR1cm4gTWF0aC5tYXgoXHJcbiAgICAgICAgICAgIDcsXHJcbiAgICAgICAgICAgIG1lbW9yeVN0cmVuZ3RoICogM1xyXG4gICAgICAgICk7XHJcblxyXG5cclxuICAgIH1cclxuXHJcblxyXG5cclxufSIsICJpbXBvcnQgeyBWYXVsdCwgVEZpbGUgfSBmcm9tIFwib2JzaWRpYW5cIjtcclxuaW1wb3J0IHtLbm93bGVkZ2VBY3Rpdml0eX0gZnJvbSBcIi4vYW5hbHl0aWNzXCI7XHJcbmltcG9ydCB7Rm9yZ2V0dGluZ0NhbGN1bGF0b3IsRm9yZ2V0dGluZ0l0ZW19IGZyb20gXCIuL0ZvcmdldHRpbmdDYWxjdWxhdG9yXCI7XHJcbmV4cG9ydCBjbGFzcyBBbmFseXRpY3NNYW5hZ2VyIHtcclxuXHJcblxyXG5wcml2YXRlIHZhdWx0OlZhdWx0O1xyXG5cclxucHJpdmF0ZSBwbHVnaW46YW55O1xyXG5cclxucHJpdmF0ZSBmb3JnZXR0aW5nQ2FsY3VsYXRvciE6XHJcbkZvcmdldHRpbmdDYWxjdWxhdG9yO1xyXG5cclxuY29uc3RydWN0b3IoXHJcbnZhdWx0OlZhdWx0LFxyXG5wbHVnaW46YW55XHJcbil7XHJcblxyXG50aGlzLnZhdWx0PXZhdWx0O1xyXG5cclxudGhpcy5wbHVnaW49cGx1Z2luO1xyXG5cclxudGhpcy5mb3JnZXR0aW5nQ2FsY3VsYXRvciA9XHJcbm5ldyBGb3JnZXR0aW5nQ2FsY3VsYXRvcigpO1xyXG59XHJcblxyXG5nZXRTY29wZUZpbGVzKCk6VEZpbGVbXXtcclxuXHJcblxyXG5jb25zdCB2YXVsdCA9XHJcbnRoaXMucGx1Z2luLmFwcC52YXVsdDtcclxuXHJcblxyXG5cclxuLy8gXHU2NTc0XHU0RTJBXHU1RTkzXHJcblxyXG5pZihcclxudGhpcy5wbHVnaW4uc2V0dGluZ3MuYW5hbHl0aWNzU2NvcGU9PT1cInZhdWx0XCJcclxuKXtcclxuXHJcbnJldHVybiB2YXVsdFxyXG4uZ2V0TWFya2Rvd25GaWxlcygpO1xyXG5cclxufVxyXG5cclxuXHJcblxyXG4vLyBcdTgxRUFcdTVCOUFcdTRFNDlcdThERUZcdTVGODRcclxuXHJcbmNvbnN0IHBhdGhzID1cclxudGhpcy5wbHVnaW4uc2V0dGluZ3MuYW5hbHl0aWNzUGF0aHM7XHJcblxyXG5jb25zdCBmaWxlcyA9XHJcbnZhdWx0LmdldE1hcmtkb3duRmlsZXMoKTtcclxuXHJcbmNvbnN0IG1hdGNoZWQgPVxyXG5maWxlcy5maWx0ZXIoXHJcbihmaWxlOlRGaWxlKT0+e1xyXG5cclxucmV0dXJuIHBhdGhzLnNvbWUoXHJcbihwYXRoOnN0cmluZyk9PntcclxuXHJcblxyXG5yZXR1cm4gKFxyXG5maWxlLnBhdGg9PT1wYXRoXHJcbnx8XHJcbmZpbGUucGF0aC5zdGFydHNXaXRoKFxyXG5wYXRoK1wiL1wiXHJcbilcclxuXHJcbik7XHJcblxyXG5cclxufSk7XHJcblxyXG5cclxufSk7XHJcblxyXG5yZXR1cm4gbWF0Y2hlZDtcclxufVxyXG5cclxuYXN5bmMgY29sbGVjdCgpe1xyXG5cclxuXHJcbmlmKHRoaXMucGx1Z2luLnNldHRpbmdzLmFuYWx5dGljc0NhY2hlKXtcclxuXHJcbnJldHVybiB0aGlzLnBsdWdpbi5zZXR0aW5ncy5hbmFseXRpY3NDYWNoZTtcclxuXHJcbn1cclxuXHJcblxyXG5yZXR1cm4gYXdhaXQgdGhpcy5yZWZyZXNoKCk7XHJcblxyXG5cclxufVxyXG5cclxuXHJcblxyXG5cclxuXHJcbmFzeW5jIHJlZnJlc2goKXtcclxuXHJcblxyXG5jb25zdCBzY29wZUZpbGVzPVxyXG50aGlzLmdldFNjb3BlRmlsZXMoKTtcclxuXHJcblxyXG5cclxubGV0IG1hc3Rlcnk9e1xyXG5cclxubGV2ZWwxOjAsXHJcbmxldmVsMjowLFxyXG5sZXZlbDM6MCxcclxubGV2ZWw0OjAsXHJcbmxldmVsNTowXHJcblxyXG59O1xyXG5cclxuXHJcblxyXG5sZXQga25vd2xlZGdlQ291bnQ9MDtcclxuXHJcblxyXG5cclxuZm9yKFxyXG5jb25zdCBmaWxlIG9mIHNjb3BlRmlsZXNcclxuKXtcclxuXHJcblxyXG5pZihcclxuZmlsZS5wYXRoLnN0YXJ0c1dpdGgoXHJcblwiMDEgS25vd2xlZGdlXCJcclxuKVxyXG4pe1xyXG5cclxuXHJcbmtub3dsZWRnZUNvdW50Kys7XHJcblxyXG5cclxuY29uc3QgY29udGVudCA9XHJcbmF3YWl0IHRoaXMudmF1bHQucmVhZChmaWxlKTtcclxuXHJcblxyXG5cclxuY29uc3QgcmVzdWx0ID1cclxuY29udGVudC5tYXRjaChcclxuL21hc3Rlcnk6XFxzKihcXGQpL1xyXG4pO1xyXG5cclxuXHJcblxyXG5pZihyZXN1bHQpe1xyXG5cclxuY29uc3QgbGV2ZWwgPVxyXG5OdW1iZXIocmVzdWx0WzFdKTtcclxuXHJcblxyXG5tYXN0ZXJ5W1xyXG5gbGV2ZWwke2xldmVsfWAgYXMga2V5b2YgdHlwZW9mIG1hc3RlcnlcclxuXSsrO1xyXG5cclxufVxyXG5cclxuXHJcbn1cclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcbmNvbnN0IGRhdGE9e1xyXG5cclxuXHJcbnRvdGFsRmlsZXM6XHJcbnNjb3BlRmlsZXMubGVuZ3RoLFxyXG5cclxuXHJcbmtub3dsZWRnZUNvdW50LFxyXG5cclxuXHJcbnJlY2VudFVwZGF0ZXM6XHJcbnNjb3BlRmlsZXMuZmlsdGVyKFxyXG4oZjpURmlsZSk9PlxyXG5EYXRlLm5vdygpXHJcbi1cclxuZi5zdGF0Lm10aW1lXHJcbjxcclxuNyoyNCo2MCo2MCoxMDAwXHJcbikubGVuZ3RoLFxyXG5cclxuXHJcbm1hc3RlcnksXHJcblxyXG5cclxucmV2aWV3OntcclxudG90YWw6MCxcclxubmVlZFJldmlldzowXHJcbn0sXHJcblxyXG5cclxubGFzdFVwZGF0ZWQ6XHJcbkRhdGUubm93KClcclxuXHJcblxyXG59O1xyXG5cclxuXHJcblxyXG50aGlzLnBsdWdpbi5zZXR0aW5ncy5hbmFseXRpY3NDYWNoZT1kYXRhO1xyXG5cclxuXHJcblxyXG5hd2FpdCB0aGlzLnBsdWdpbi5zYXZlU2V0dGluZ3MoKTtcclxuXHJcblxyXG5cclxucmV0dXJuIGRhdGE7XHJcblxyXG5cclxufVxyXG5cclxuYXN5bmMgZ2V0QWN0aXZpdHkoXHJcbiAgICBmaWxlczpURmlsZVtdXHJcbilcclxuOlxyXG5Qcm9taXNlPEtub3dsZWRnZUFjdGl2aXR5W10+e1xyXG5cclxuXHJcblxyXG5jb25zdCByZXN1bHQ6XHJcbktub3dsZWRnZUFjdGl2aXR5W11cclxuPVtdO1xyXG5cclxuXHJcblxyXG5mb3IoXHJcbmNvbnN0IGZpbGUgb2YgZmlsZXNcclxuKXtcclxuXHJcblxyXG5jb25zdCBjb250ZW50ID1cclxuYXdhaXQgdGhpcy52YXVsdC5yZWFkKGZpbGUpO1xyXG5cclxuXHJcbmNvbnN0IG5vdGVEYXRhID1cclxudGhpcy5wbHVnaW4uc3RvcmFnZVxyXG4uZ2V0RGF0YSgpXHJcbi5ub3Rlc1tmaWxlLnBhdGhdXHJcbj8/XHJcbntcclxub3BlbkNvdW50OjAsXHJcbnRvdGFsQWN0aXZlVGltZTowLFxyXG5sYXN0T3BlbmVkOjBcclxufTtcclxuXHJcblxyXG5jb25zdCBhY3Rpdml0eSA9IHtcclxuXHJcbm9wZW5Db3VudDpcclxubm90ZURhdGEub3BlbkNvdW50ID8/IDAsXHJcblxyXG5lZGl0Q291bnQ6MCxcclxuXHJcbnN0YXlUaW1lOlxyXG4obm90ZURhdGEudG90YWxBY3RpdmVUaW1lID8/IDApXHJcbioxMDAwLFxyXG5cclxubGFzdE9wZW46XHJcbm5vdGVEYXRhLmxhc3RPcGVuZWQgPz8gMCxcclxuXHJcbmxhc3RFZGl0OjBcclxuXHJcbn07XHJcblxyXG5cclxuY29uc3Qgb3BlbkNvdW50ID1cclxuYWN0aXZpdHkub3BlbkNvdW50O1xyXG5cclxuXHJcbmNvbnN0IGVkaXRDb3VudCA9XHJcbmFjdGl2aXR5LmVkaXRDb3VudDtcclxuXHJcblxyXG5jb25zdCBzdGF5VGltZSA9XHJcbmFjdGl2aXR5LnN0YXlUaW1lO1xyXG5cclxuXHJcblxyXG5cclxuY29uc3Qgbm93ID1cclxuRGF0ZS5ub3coKTtcclxuXHJcbmNvbnN0IGRheXNTaW5jZU9wZW4gPVxyXG5hY3Rpdml0eS5sYXN0T3BlblxyXG4/XHJcbihub3ctYWN0aXZpdHkubGFzdE9wZW4pXHJcbi9cclxuODY0MDAwMDBcclxuOlxyXG45OTk7XHJcblxyXG5jb25zdCBkYXlzU2luY2VFZGl0ID1cclxuYWN0aXZpdHkubGFzdEVkaXRcclxuP1xyXG4obm93LWFjdGl2aXR5Lmxhc3RFZGl0KVxyXG4vXHJcbjg2NDAwMDAwXHJcbjpcclxuOTk5O1xyXG5cclxuXHJcblxyXG5cclxuY29uc3Qgb3BlblNjb3JlID1cclxuYWN0aXZpdHkub3BlbkNvdW50ICpcclxuTWF0aC5leHAoXHJcbi1kYXlzU2luY2VPcGVuLzYwXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGVkaXRTY29yZSA9XHJcbmFjdGl2aXR5LmVkaXRDb3VudCAqXHJcbk1hdGguZXhwKFxyXG4tZGF5c1NpbmNlRWRpdC80NVxyXG4pO1xyXG5cclxuXHJcblxyXG5jb25zdCBzdGF5U2NvcmUgPVxyXG4oYWN0aXZpdHkuc3RheVRpbWUvMzYwMDAwMClcclxuKlxyXG4wLjU7XHJcblxyXG5cclxuXHJcbmNvbnN0IHNjb3JlID1cclxuXHJcbm9wZW5TY29yZSowLjRcclxuXHJcbitcclxuXHJcbmVkaXRTY29yZSowLjM1XHJcblxyXG4rXHJcblxyXG5zdGF5U2NvcmUqMC4xNVxyXG5cclxuK1xyXG5cclxuTWF0aC5tYXgoXHJcbjAsXHJcbjEwMC1kYXlzU2luY2VPcGVuXHJcbikqMC4xO1xyXG5cclxuXHJcbnJlc3VsdC5wdXNoKHtcclxuXHJcbnRpdGxlOmZpbGUuYmFzZW5hbWUsXHJcblxyXG5wYXRoOmZpbGUucGF0aCxcclxuXHJcbnNjb3JlLFxyXG5cclxub3BlbkNvdW50LFxyXG5cclxuZWRpdENvdW50LFxyXG5cclxuc3RheVRpbWUsXHJcblxyXG5sYXN0TW9kaWZpZWQ6ZmlsZS5zdGF0Lm10aW1lXHJcblxyXG5cclxufSk7XHJcblxyXG5cclxufVxyXG5cclxuXHJcblxyXG5yZXR1cm4gcmVzdWx0O1xyXG5cclxuXHJcbn1cclxuXHJcbmFzeW5jIGdldEZvcmdldHRpbmdEYXRhKFxyXG5maWxlczpURmlsZVtdXHJcbik6XHJcblByb21pc2U8Rm9yZ2V0dGluZ0l0ZW1bXT57XHJcblxyXG5cclxuY29uc3QgYWN0aXZpdGllczphbnlbXT1bXTtcclxuXHJcblxyXG5cclxuY29uc3QgZGF0YSA9XHJcbnRoaXMucGx1Z2luLnN0b3JhZ2VcclxuLmdldERhdGEoKTtcclxuXHJcblxyXG5cclxuZm9yKFxyXG5jb25zdCBmaWxlIG9mIGZpbGVzXHJcbil7XHJcblxyXG5cclxuY29uc3Qgbm90ZURhdGEgPVxyXG5kYXRhLm5vdGVzW2ZpbGUucGF0aF1cclxuPz9cclxue1xyXG5cclxucGF0aDpmaWxlLnBhdGgsXHJcblxyXG5vcGVuQ291bnQ6MCxcclxuXHJcbnRvdGFsQWN0aXZlVGltZTowLFxyXG5cclxubGFzdE9wZW5lZDowLFxyXG5cclxuY3JlYXRlZDpmaWxlLnN0YXQuY3RpbWVcclxuXHJcbn07XHJcblxyXG5cclxuXHJcbmFjdGl2aXRpZXMucHVzaCh7XHJcblxyXG5wYXRoOmZpbGUucGF0aCxcclxuXHJcblxyXG5vcGVuQ291bnQ6XHJcbm5vdGVEYXRhLm9wZW5Db3VudFxyXG4/P1xyXG4wLFxyXG5cclxuXHJcbnRvdGFsQWN0aXZlVGltZTpcclxubm90ZURhdGEudG90YWxBY3RpdmVUaW1lXHJcbj8/XHJcbjAsXHJcblxyXG5cclxubGFzdE9wZW5lZDpcclxubm90ZURhdGEubGFzdE9wZW5lZFxyXG4/P1xyXG4wLFxyXG5cclxuXHJcbmNyZWF0ZWQ6XHJcbm5vdGVEYXRhLmNyZWF0ZWRcclxuPz9cclxuZmlsZS5zdGF0LmN0aW1lLFxyXG5cclxuXHJcbnJldmlld0NvdW50OlxyXG5ub3RlRGF0YS5yZXZpZXdDb3VudFxyXG4/P1xyXG4wLFxyXG5cclxuXHJcbmxhc3RSZXZpZXdlZDpcclxubm90ZURhdGEubGFzdFJldmlld2VkXHJcbj8/XHJcbjAsXHJcblxyXG5cclxubWVtb3J5U3RyZW5ndGg6XHJcbm5vdGVEYXRhLm1lbW9yeVN0cmVuZ3RoXHJcbj8/XHJcbjBcclxuXHJcbn0pO1xyXG5cclxuXHJcbn1cclxuXHJcblxyXG5cclxucmV0dXJuIHRoaXMuZm9yZ2V0dGluZ0NhbGN1bGF0b3JcclxuLmNhbGN1bGF0ZShcclxuYWN0aXZpdGllc1xyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbn1cclxuXHJcbiIsICJpbXBvcnQge1xyXG5Xb3Jrc3BhY2VMZWFmLFxyXG5JdGVtVmlld1xyXG59IGZyb20gXCJvYnNpZGlhblwiO1xyXG5cclxuaW1wb3J0IE9wZW5MZW5zUGx1Z2luIFxyXG5mcm9tIFwiLi4vbWFpblwiO1xyXG5cclxuXHJcbmV4cG9ydCBjb25zdCBBTkFMWVRJQ1NfVklFVyA9XHJcblwib3Blbi1sZW5zLWFuYWx5dGljc1wiO1xyXG5cclxuXHJcbmV4cG9ydCBjbGFzcyBBbmFseXRpY3NWaWV3IFxyXG5leHRlbmRzIEl0ZW1WaWV3IHtcclxuXHJcblxyXG5wbHVnaW46T3BlbkxlbnNQbHVnaW47XHJcblxyXG5cclxuY29uc3RydWN0b3IoXHJcbmxlYWY6V29ya3NwYWNlTGVhZixcclxucGx1Z2luOk9wZW5MZW5zUGx1Z2luXHJcbil7XHJcblxyXG5zdXBlcihsZWFmKTtcclxuXHJcbnRoaXMucGx1Z2luPXBsdWdpbjtcclxuXHJcbn1cclxuXHJcblxyXG5cclxuZ2V0Vmlld1R5cGUoKXtcclxuXHJcbnJldHVybiBBTkFMWVRJQ1NfVklFVztcclxuXHJcbn1cclxuXHJcblxyXG5cclxuZ2V0RGlzcGxheVRleHQoKXtcclxuXHJcbnJldHVybiBcIkFuYWx5dGljc1wiO1xyXG5cclxufVxyXG5cclxuXHJcblxyXG5hc3luYyBvbk9wZW4oKXtcclxuXHJcblxyXG5jb25zdCBjb250YWluZXIgPVxyXG50aGlzLmNvbnRhaW5lckVsLmNoaWxkcmVuWzFdO1xyXG5cclxuXHJcbmNvbnRhaW5lci5lbXB0eSgpO1xyXG5cclxuXHJcbmNvbnRhaW5lci5jcmVhdGVFbChcclxuXCJoMlwiLFxyXG57XHJcbnRleHQ6XCJcdUQ4M0RcdURDQ0EgT3BlbiBMZW5zIEFuYWx5dGljc1wiXHJcbn1cclxuKTtcclxuXHJcblxyXG5cclxuY29uc3QgZGF0YSA9XHJcbmF3YWl0IHRoaXMucGx1Z2luLmFuYWx5dGljcy5jb2xsZWN0KCk7XHJcblxyXG5cclxuXHJcbmNvbnN0IGNhcmQgPVxyXG5jb250YWluZXIuY3JlYXRlRGl2KFxyXG5cImFuYWx5dGljcy1jYXJkXCJcclxuKTtcclxuXHJcblxyXG5cclxuY2FyZC5jcmVhdGVFbChcclxuXCJwXCIsXHJcbntcclxudGV4dDpcclxuYFx1RDgzRFx1RENEQSBLbm93bGVkZ2U6ICR7ZGF0YS5rbm93bGVkZ2VDb3VudH1gXHJcbn1cclxuKTtcclxuXHJcblxyXG5jYXJkLmNyZWF0ZUVsKFxyXG5cInBcIixcclxue1xyXG50ZXh0OlxyXG5gXHVEODNEXHVEQ0M0IEZpbGVzOiAke2RhdGEudG90YWxGaWxlc31gXHJcbn1cclxuKTtcclxuXHJcblxyXG5cclxuY2FyZC5jcmVhdGVFbChcclxuXCJwXCIsXHJcbntcclxudGV4dDpcclxuYFx1RDgzRFx1REQyNSBVcGRhdGVkIHRoaXMgd2VlazogJHtkYXRhLnJlY2VudFVwZGF0ZXN9YFxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnRhaW5lci5jcmVhdGVFbChcclxuXCJoM1wiLFxyXG57XHJcbnRleHQ6XCJcdUQ4M0VcdURERTAgTWFzdGVyeVwiXHJcbn1cclxuKTtcclxuXHJcblxyXG5cclxuT2JqZWN0LmVudHJpZXMoXHJcbmRhdGEubWFzdGVyeVxyXG4pXHJcbi5mb3JFYWNoKFxyXG4oW2xldmVsLGNvdW50XSk9PntcclxuXHJcblxyXG5jb250YWluZXIuY3JlYXRlRWwoXHJcblwicFwiLFxyXG57XHJcbnRleHQ6XHJcbmAke2xldmVsfTogJHtjb3VudH1gXHJcbn1cclxuKTtcclxuXHJcblxyXG59KTtcclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcbn0iLCAiaW1wb3J0IHsgS25vd2xlZGdlQWN0aXZpdHkgfSBmcm9tIFwiLi4vbW9kdWxlcy9hbmFseXRpY3NcIjtcclxuXHJcbmltcG9ydCB7XHJcblRGaWxlLCBOb3RpY2VcclxufSBmcm9tIFwib2JzaWRpYW5cIjtcclxuXHJcbmltcG9ydCBPcGVuTGVuc1BsdWdpblxyXG5mcm9tIFwiLi4vLi4vbWFpblwiO1xyXG5cclxuaW1wb3J0IHtcclxuQW5hbHl0aWNzU3RvcmVcclxufVxyXG5mcm9tIFwiLi4vbW9kdWxlcy9BbmFseXRpY3NTdG9yZVwiO1xyXG5cclxuaW1wb3J0IHtBbmFseXRpY3NNYW5hZ2VyfSBmcm9tIFwiLi4vbW9kdWxlcy9BbmFseXRpY3NNYW5hZ2VyXCI7XHJcblxyXG5pbXBvcnQgeyBBY3Rpdml0eUhlYXRtYXBNb2RhbCB9IGZyb20gXCIuLi9BY3Rpdml0eUhlYXRtYXBNb2RhbFwiO1xyXG5leHBvcnQgY2xhc3MgQWN0aXZpdHlIZWF0bWFwIHtcclxuXHJcbiAgICBwbHVnaW4hOk9wZW5MZW5zUGx1Z2luO1xyXG4gICAgcHJpdmF0ZSBzdG9yZSE6QW5hbHl0aWNzU3RvcmU7XHJcbiAgICBwcml2YXRlIGNvbnRhaW5lciE6SFRNTEVsZW1lbnQ7XHJcbiAgXHJcbiAgICBwcml2YXRlIGxpbWl0Om51bWJlcj0xMDtcclxuICAgIHByaXZhdGUgb3B0aW9uczphbnk7XHJcbiAgICBwcml2YXRlIGN0eDphbnk7XHJcbiAgICBwcml2YXRlIGN1cnJlbnREYXRhOktub3dsZWRnZUFjdGl2aXR5W109W107XHJcbiAgICBwcml2YXRlIHNvdXJjZVBhdGg6c3RyaW5nO1xyXG4gICAgcHJpdmF0ZSBibG9ja0lkOnN0cmluZztcclxuICAgIHByaXZhdGUgY3VycmVudE9wdGlvbnM6YW55PXt9O1xyXG5cclxuICAgIHByaXZhdGUgYW5hbHl0aWNzTWFuYWdlciE6QW5hbHl0aWNzTWFuYWdlcjtcclxuXHJcbiAgICBwcml2YXRlIHBhcnNlKFxyXG5zb3VyY2U6c3RyaW5nXHJcbil7XHJcblxyXG59XHJcblxyXG5cclxuY29uc3RydWN0b3IoXHJcbnBsdWdpbjpPcGVuTGVuc1BsdWdpbixcclxuc3RvcmU6QW5hbHl0aWNzU3RvcmUsXHJcbmFuYWx5dGljc01hbmFnZXI6QW5hbHl0aWNzTWFuYWdlcixcclxuc291cmNlUGF0aDpzdHJpbmc9XCJcIixcclxuYmxvY2tJZDpzdHJpbmc9XCJcIlxyXG4pe1xyXG5cclxuICAgIGNvbnNvbGUubG9nKFxyXG5cIkNPTlNUUlVDVE9SIEFSR1VNRU5UOlwiLFxyXG5KU09OLnN0cmluZ2lmeShzb3VyY2VQYXRoKVxyXG4pO1xyXG5cclxudGhpcy5wbHVnaW49cGx1Z2luO1xyXG50aGlzLnN0b3JlPXN0b3JlO1xyXG50aGlzLmFuYWx5dGljc01hbmFnZXI9YW5hbHl0aWNzTWFuYWdlcjtcclxudGhpcy5zb3VyY2VQYXRoID0gc291cmNlUGF0aDtcclxudGhpcy5ibG9ja0lkID0gYmxvY2tJZDtcclxuXHJcbmNvbnNvbGUubG9nKFxyXG5cIkhFQVRNQVAgU09VUkNFIFJFQ0VJVkVEXCIsXHJcbnNvdXJjZVBhdGhcclxuKTtcclxuXHJcbn1cclxuXHJcblxyXG5yZW5kZXIoXHJcbiAgICBcclxuY29udGFpbmVyOkhUTUxFbGVtZW50LFxyXG5kYXRhOktub3dsZWRnZUFjdGl2aXR5W10sXHJcbm9wdGlvbnM6YW55LFxyXG5cclxuXHJcbilcclxuXHJcblxyXG5cclxue1xyXG4gICAgdGhpcy5jdXJyZW50T3B0aW9ucyA9IHtcclxuICAgIC4uLm9wdGlvbnNcclxufTtcclxuXHJcbiAgICB0cnl7XHJcbnRoaXMuY29udGFpbmVyID0gY29udGFpbmVyO1xyXG5cclxudGhpcy5jdXJyZW50RGF0YSA9IGRhdGE7XHJcblxyXG5cclxudGhpcy5vcHRpb25zID0ge1xyXG4gICAgLi4udGhpcy5vcHRpb25zLFxyXG4gICAgLi4ub3B0aW9uc1xyXG59O1xyXG5cclxuXHJcblxyXG5cclxuY29udGFpbmVyLmVtcHR5KCk7XHJcblxyXG5jb250YWluZXIuc3R5bGUuc2V0UHJvcGVydHkoXHJcblwiLS1vcGVubGVucy1iZ1wiLFxyXG5vcHRpb25zLmJhY2tncm91bmRcclxuKTtcclxuXHJcblxyXG5jb250YWluZXIuc3R5bGUuc2V0UHJvcGVydHkoXHJcblwiLS1vcGVubGVucy1jYXJkXCIsXHJcbm9wdGlvbnMuY2FyZENvbG9yXHJcbik7XHJcblxyXG5cclxuY29udGFpbmVyLnN0eWxlLnNldFByb3BlcnR5KFxyXG5cIi0tb3BlbmxlbnMtYmFyXCIsXHJcbm9wdGlvbnMuYmFyQ29sb3JcclxuKTtcclxuXHJcblxyXG5cclxuXHJcbmNvbnN0IHdyYXBwZXIgPVxyXG5jb250YWluZXIuY3JlYXRlRGl2KFxyXG57XHJcbmNsczpcIm9wZW5sZW5zLWhlYXRtYXBcIlxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbi8vIGhlYWRlclxyXG5cclxuY29uc3QgaGVhZGVyID1cclxud3JhcHBlci5jcmVhdGVEaXYoXHJcbntcclxuY2xzOlwib3BlbmxlbnMtaGVhdG1hcC1oZWFkZXJcIlxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbmhlYWRlci5jcmVhdGVFbChcclxuXCJoM1wiLFxyXG57XHJcbnRleHQ6XCJcdUQ4M0RcdUREMjUgS25vd2xlZGdlIEFjdGl2aXR5XCJcclxufVxyXG4pO1xyXG5cclxuXHJcblxyXG5jb25zdCBzZXR0aW5nID1cclxuaGVhZGVyLmNyZWF0ZUVsKFxyXG5cImJ1dHRvblwiLFxyXG57XHJcbnRleHQ6XCJcdTI2OTlcIlxyXG59XHJcbik7XHJcblxyXG5cclxuc2V0dGluZy5hZGRFdmVudExpc3RlbmVyKFxyXG5cImNsaWNrXCIsXHJcbigpPT57XHJcblxyXG5cclxubmV3IEFjdGl2aXR5SGVhdG1hcE1vZGFsKFxyXG50aGlzLnBsdWdpbixcclxudGhpcy5jdXJyZW50T3B0aW9ucyxcclxuYXN5bmMobmV3T3B0aW9uczphbnkpPT57XHJcblxyXG4gICAgY29uc29sZS5sb2coXHJcblwiTkVXIE9QVElPTlNcIixcclxubmV3T3B0aW9uc1xyXG4pO1xyXG5cclxuYXdhaXQgdGhpcy51cGRhdGVNYXJrZG93bkJsb2NrKFxyXG4gICAgbmV3T3B0aW9uc1xyXG4pO1xyXG5cclxuY29uc3QgZmlsZXMgPVxyXG5uZXdPcHRpb25zLnNjb3BlPT09XCJ2YXVsdFwiXHJcblxyXG4/XHJcbnRoaXMucGx1Z2luLmFwcC52YXVsdC5nZXRNYXJrZG93bkZpbGVzKClcclxuXHJcbjpcclxuXHJcbnRoaXMucGx1Z2luLmFwcC52YXVsdFxyXG4uZ2V0TWFya2Rvd25GaWxlcygpXHJcbi5maWx0ZXIoXHJcbmZpbGU9PlxyXG5maWxlLnBhdGguc3RhcnRzV2l0aChcclxubmV3T3B0aW9ucy5zY29wZVxyXG4pXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IG5ld0RhdGEgPVxyXG5hd2FpdCB0aGlzLnBsdWdpbi5hbmFseXRpY3MuZ2V0QWN0aXZpdHkoXHJcbmZpbGVzXHJcbik7XHJcblxyXG5cclxuXHJcblxyXG59LFxyXG50aGlzLnNvdXJjZVBhdGhcclxuKVxyXG4ub3BlbigpO1xyXG5cclxufVxyXG4pO1xyXG5cclxuXHJcblxyXG5cclxuXHJcbmNvbnN0IG5vdGVzID1cclxuWy4uLmRhdGFdXHJcbi5zb3J0KFxyXG4oYSxiKT0+e1xyXG5cclxuICAgIGlmKFxyXG5iLnNjb3JlIT09YS5zY29yZVxyXG4pe1xyXG5cclxucmV0dXJuIGIuc2NvcmUtYS5zY29yZTtcclxuXHJcbn1cclxuXHJcblxyXG5yZXR1cm4gKFxyXG5iLmxhc3RNb2RpZmllZFxyXG4tXHJcbmEubGFzdE1vZGlmaWVkXHJcbik7XHJcblxyXG5cclxufSlcclxuLnNsaWNlKFxyXG4wLFxyXG5vcHRpb25zLmxpbWl0ID8/IDEwXHJcbik7XHJcblxyXG5cclxuaWYobm90ZXMubGVuZ3RoPT09MCl7XHJcblxyXG5jb250YWluZXIuY3JlYXRlRWwoXHJcblwicFwiLFxyXG57XHJcbnRleHQ6XHJcblwiTm8gYWN0aXZpdHkgZGF0YSB5ZXQuXCJcclxufVxyXG4pO1xyXG5cclxuXHJcbnJldHVybjtcclxuXHJcbn1cclxuXHJcblxyXG5cclxuXHJcblxyXG5ub3Rlcy5mb3JFYWNoKFxyXG4obm90ZSk9PntcclxuXHJcblxyXG5jb25zdCBpdGVtID1cclxuY29udGFpbmVyLmNyZWF0ZURpdihcclxuXCJvcGVubGVucy1hY3Rpdml0eS1jYXJkXCJcclxuKTtcclxuXHJcbml0ZW0uc2V0QXR0cmlidXRlKFxyXG5cInRpdGxlXCIsXHJcbmBcclxuXHU2MjUzXHU1RjAwXHU2QjIxXHU2NTcwOiAke25vdGUub3BlbkNvdW50fVxyXG5cclxuXHU3RjE2XHU4RjkxXHU2QjIxXHU2NTcwOiAke25vdGUuZWRpdENvdW50fVxyXG5cclxuXHU5NjA1XHU4QkZCXHU2NUY2XHU5NUY0OlxyXG4ke01hdGgucm91bmQoXHJcbm5vdGUuc3RheVRpbWUgLyA2MDAwMFxyXG4pfVxyXG5cdTUyMDZcdTk0OUZcclxuXHJcblNjb3JlOlxyXG4ke01hdGgucm91bmQobm90ZS5zY29yZSl9XHJcbmBcclxuKTtcclxuXHJcbml0ZW0uYWRkRXZlbnRMaXN0ZW5lcihcclxuXCJjbGlja1wiLFxyXG4oZSk9PntcclxuXHJcblxyXG5pZihlLmN0cmxLZXkpe1xyXG5cclxudGhpcy5wbHVnaW4uYXBwLndvcmtzcGFjZVxyXG4ub3BlbkxpbmtUZXh0KFxyXG5ub3RlLnBhdGgsXHJcblwiXCIsXHJcbmZhbHNlXHJcbik7XHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5cclxubmV3IE5vdGljZShcclxuYFxyXG4ke25vdGUudGl0bGV9XHJcblxyXG5cdTYyNTNcdTVGMDA6XHJcbiR7bm90ZS5vcGVuQ291bnR9XHJcblxyXG5cdTdGMTZcdThGOTE6XHJcbiR7bm90ZS5lZGl0Q291bnR9XHJcblxyXG5cdTk2MDVcdThCRkI6XHJcbiR7TWF0aC5yb3VuZChub3RlLnN0YXlUaW1lLzYwMDAwKX1cclxuXHU1MjA2XHU5NDlGXHJcblxyXG5TY29yZTpcclxuJHtNYXRoLnJvdW5kKG5vdGUuc2NvcmUpfVxyXG5gXHJcbik7XHJcblxyXG5cclxuXHJcbn1cclxuKTtcclxuXHJcblxyXG5jb25zdCBuYW1lID1cclxuaXRlbS5jcmVhdGVEaXYoXHJcblwib3BlbmxlbnMtbm90ZS1uYW1lXCJcclxuKTtcclxuXHJcblxyXG5uYW1lLnNldFRleHQoXHJcbm5vdGUudGl0bGVcclxuKTtcclxuXHJcblxyXG5cclxuY29uc3QgYmFyV3JhcHBlciA9XHJcbml0ZW0uY3JlYXRlRGl2KFxyXG5cIm9wZW5sZW5zLWJhci13cmFwcGVyXCJcclxuKTtcclxuXHJcblxyXG5cclxuY29uc3QgYmFyID1cclxuYmFyV3JhcHBlci5jcmVhdGVEaXYoXHJcblwib3BlbmxlbnMtYmFyXCJcclxuKTtcclxuXHJcblxyXG5cclxuLyoqXHJcbiAqIFx1OTU3Rlx1NUVBNlx1RkYxQVxyXG4gKiBcdTY4MzlcdTYzNkVcdTYyNTNcdTVGMDBcdTZCMjFcdTY1NzBcclxuICovXHJcbmNvbnN0IG1heFNjb3JlID1cclxuTWF0aC5tYXgoXHJcbi4uLmRhdGEubWFwKFxyXG5uPT5uLnNjb3JlXHJcbiksXHJcbjFcclxuKTtcclxuY29uc3Qgd2lkdGggPVxyXG4obm90ZS5zY29yZS9tYXhTY29yZSkqMTAwO1xyXG5cclxuYmFyLnN0eWxlLndpZHRoID1cclxuYCR7d2lkdGh9JWA7XHJcblxyXG5cclxuXHJcbi8qKlxyXG4gKiBcdTZERjFcdTZENDVcdUZGMUFcclxuICogXHU3RjE2XHU4RjkxXHU2QjIxXHU2NTcwICsgXHU1MDVDXHU3NTU5XHU2NUY2XHU5NUY0XHJcbiAqL1xyXG5jb25zdCBzdGF5U2NvcmUgPVxyXG5NYXRoLm1pbihcclxubm90ZS5zdGF5VGltZSAvXHJcbjM2MDAwMDAsXHJcbjEwXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGludGVuc2l0eSA9XHJcbk1hdGgubWluKFxyXG4oXHJcbm5vdGUuZWRpdENvdW50KjAuNlxyXG4rXHJcbnN0YXlTY29yZSowLjRcclxuKVxyXG4vMTAsXHJcbjFcclxuKTtcclxuXHJcblxyXG5cclxuYmFyLnN0eWxlLm9wYWNpdHkgPVxyXG5TdHJpbmcoXHJcbjAuMjUrXHJcbmludGVuc2l0eSowLjc1XHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IHNjb3JlID1cclxuaXRlbS5jcmVhdGVEaXYoXHJcblwib3BlbmxlbnMtc2NvcmVcIlxyXG4pO1xyXG5cclxuXHJcbnNjb3JlLnNldFRleHQoXHJcbmAke01hdGgucm91bmQobm90ZS5zY29yZSl9YFxyXG4pO1xyXG5cclxuXHJcblxyXG59XHJcblxyXG5cclxuKTtcclxuXHJcblxyXG59XHJcblxyXG5jYXRjaChlcnJvcil7XHJcblxyXG5jb25zb2xlLmVycm9yKFxyXG5cIk9wZW5MZW5zIEhlYXRtYXAgUmVuZGVyIEVycm9yOlwiLFxyXG5lcnJvclxyXG4pO1xyXG5cclxuY29udGFpbmVyLmNyZWF0ZUVsKFxyXG5cInBcIixcclxue1xyXG50ZXh0OlwiSGVhdG1hcCByZW5kZXIgZmFpbGVkLiBDaGVjayBjb25zb2xlLlwiXHJcbn1cclxuKTtcclxuXHJcbn1cclxuXHJcbn1cclxuXHJcbmFzeW5jIHVwZGF0ZUJsb2NrKG9wdGlvbnM6YW55KXtcclxuXHJcbmNvbnN0IGFic3RyYWN0RmlsZSA9XHJcbnRoaXMucGx1Z2luLmFwcC52YXVsdFxyXG4uZ2V0QWJzdHJhY3RGaWxlQnlQYXRoKFxyXG50aGlzLnNvdXJjZVBhdGhcclxuKTtcclxuXHJcblxyXG5pZighKGFic3RyYWN0RmlsZSBpbnN0YW5jZW9mIFRGaWxlKSl7XHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5cclxubGV0IGNvbnRlbnQgPVxyXG5hd2FpdCB0aGlzLnBsdWdpbi5hcHAudmF1bHQucmVhZChcclxuYWJzdHJhY3RGaWxlXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGJsb2NrUmVnZXggPVxyXG4vYGBgb3Blbi1sZW5zW1xcc1xcU10qP2BgYC87XHJcblxyXG5jb25zdCBuZXdCbG9jayA9XHJcbmBcclxuXFxgXFxgXFxgb3Blbi1sZW5zXHJcbnR5cGU6YWN0aXZpdHlcclxuc2NvcGU6JHtvcHRpb25zLnNjb3BlfVxyXG5saW1pdDoke29wdGlvbnMubGltaXR9XHJcbmJhY2tncm91bmQ6JHtvcHRpb25zLmJhY2tncm91bmR9XHJcbmNhcmRDb2xvcjoke29wdGlvbnMuY2FyZENvbG9yfVxyXG5iYXJDb2xvcjoke29wdGlvbnMuYmFyQ29sb3J9XHJcblxcYFxcYFxcYFxyXG5gO1xyXG5cclxuXHJcblxyXG5jb250ZW50ID1cclxuY29udGVudC5yZXBsYWNlKFxyXG5ibG9ja1JlZ2V4LFxyXG5uZXdCbG9jay50cmltKClcclxuKTtcclxuXHJcblxyXG5cclxuYXdhaXQgdGhpcy5wbHVnaW4uYXBwLnZhdWx0Lm1vZGlmeShcclxuYWJzdHJhY3RGaWxlLFxyXG5jb250ZW50XHJcbik7XHJcblxyXG59XHJcblxyXG5cclxuYXN5bmMgdXBkYXRlTWFya2Rvd25CbG9jayhcclxubmV3T3B0aW9uczphbnlcclxuKXtcclxuXHJcbmlmKCF0aGlzLnNvdXJjZVBhdGgpe1xyXG5jb25zb2xlLndhcm4oXHJcblwiTm8gc291cmNlIHBhdGhcIlxyXG4pO1xyXG5yZXR1cm47XHJcbn1cclxuXHJcblxyXG5jb25zdCBmaWxlID1cclxudGhpcy5wbHVnaW4uYXBwLnZhdWx0LmdldEFic3RyYWN0RmlsZUJ5UGF0aChcclxudGhpcy5zb3VyY2VQYXRoXHJcbik7XHJcblxyXG5cclxuaWYoIShmaWxlIGluc3RhbmNlb2YgVEZpbGUpKXtcclxuY29uc29sZS53YXJuKFxyXG5cIk5vdCBhIG1hcmtkb3duIGZpbGVcIlxyXG4pO1xyXG5yZXR1cm47XHJcbn1cclxuXHJcblxyXG5sZXQgY29udGVudCA9XHJcbmF3YWl0IHRoaXMucGx1Z2luLmFwcC52YXVsdC5yZWFkKGZpbGUpO1xyXG5cclxuXHJcblxyXG5jb25zdCBibG9ja1JlZ2V4ID1cclxubmV3IFJlZ0V4cChcclxuXCJgYGBvcGVuLWxlbnNcXFxccyp0eXBlOmFjdGl2aXR5XFxcXHMqaWQ6XCJcclxuK1xyXG50aGlzLmJsb2NrSWRcclxuK1xyXG5cIltcXFxcc1xcXFxTXSo/YGBgXCJcclxuKTtcclxuXHJcblxyXG5cclxuY29uc3QgbmV3QmxvY2sgPVxyXG5gXHJcblxcYFxcYFxcYG9wZW4tbGVuc1xyXG50eXBlOmFjdGl2aXR5XHJcbmlkOiR7dGhpcy5ibG9ja0lkfVxyXG5zY29wZToke25ld09wdGlvbnMuc2NvcGV9XHJcbmxpbWl0OiR7bmV3T3B0aW9ucy5saW1pdH1cclxuYmFja2dyb3VuZDoke25ld09wdGlvbnMuYmFja2dyb3VuZH1cclxuY2FyZENvbG9yOiR7bmV3T3B0aW9ucy5jYXJkQ29sb3J9XHJcbmJhckNvbG9yOiR7bmV3T3B0aW9ucy5iYXJDb2xvcn1cclxuXFxgXFxgXFxgXHJcbmA7XHJcblxyXG5cclxuXHJcbmNvbnRlbnQgPVxyXG5jb250ZW50LnJlcGxhY2UoXHJcbmJsb2NrUmVnZXgsXHJcbm5ld0Jsb2NrLnRyaW0oKVxyXG4pO1xyXG5cclxuXHJcblxyXG5hd2FpdCB0aGlzLnBsdWdpbi5hcHAudmF1bHQubW9kaWZ5KFxyXG5maWxlLFxyXG5jb250ZW50XHJcbik7XHJcblxyXG5cclxuY29uc29sZS5sb2coXHJcblwiSEVBVE1BUCBCTE9DSyBVUERBVEVEXCJcclxuKTtcclxuXHJcblxyXG59XHJcblxyXG59IiwgImltcG9ydCB7XHJcbk1vZGFsLFxyXG5TZXR0aW5nLCBNYXJrZG93blZpZXcsIEFwcCxcclxuTnVtYmVyVmFsdWUsIE5vdGljZVxyXG59IGZyb20gXCJvYnNpZGlhblwiO1xyXG5cclxuXHJcbmltcG9ydCBPcGVuTGVuc1BsdWdpblxyXG5mcm9tIFwiLi4vbWFpblwiO1xyXG5cclxuXHJcblxyXG5leHBvcnQgY2xhc3MgQWN0aXZpdHlIZWF0bWFwTW9kYWxcclxuZXh0ZW5kcyBNb2RhbHtcclxuXHJcbnBsdWdpbjpPcGVuTGVuc1BsdWdpbjtcclxuXHJcbm9wdGlvbnM6YW55O1xyXG5cclxuXHJcbnByaXZhdGUgaW5wdXRzOmFueSA9IHt9O1xyXG5cclxuc2NvcGVNb2RlITpcclxuXCJ2YXVsdFwiXHJcbnxcclxuXCJwYXRoXCIgO1xyXG5cclxuXHJcbnNvdXJjZVBhdGg6c3RyaW5nPVwiXCI7XHJcblxyXG5ibG9ja0lkOnN0cmluZztcclxuXHJcbnBhdGhTZXR0aW5nITogSFRNTEVsZW1lbnQ7XHJcblxyXG5saW1pdD1OdW1iZXIoKVxyXG5cclxub25TYXZlOmFueTtcclxuXHJcblxyXG5yZW5kZXJQYXRoSW5wdXQoKXtcclxuXHJcbiAgICBpZih0aGlzLnBhdGhTZXR0aW5nKXtcclxuICAgICAgICB0aGlzLnBhdGhTZXR0aW5nLmVtcHR5KCk7XHJcbiAgICB9XHJcblxyXG5cclxuICAgIGlmKHRoaXMuc2NvcGVNb2RlPT09XCJwYXRoXCIpe1xyXG5cclxuICAgICAgICB0aGlzLnBhdGhTZXR0aW5nID1cclxuICAgICAgICB0aGlzLmNvbnRlbnRFbC5jcmVhdGVEaXYoKTtcclxuXHJcblxyXG4gICAgICAgIG5ldyBTZXR0aW5nKFxyXG4gICAgICAgICAgICB0aGlzLnBhdGhTZXR0aW5nXHJcbiAgICAgICAgKVxyXG4gICAgICAgIC5zZXROYW1lKFxyXG4gICAgICAgICAgICBcIlJlbGF0aXZlIFBhdGhcIlxyXG4gICAgICAgIClcclxuICAgICAgICAuc2V0RGVzYyhcclxuICAgICAgICAgICAgXCJGb2xkZXIgb3IgZmlsZSBwYXRoIGluc2lkZSB5b3VyIHZhdWx0XCJcclxuICAgICAgICApXHJcbiAgICAgICAgLmFkZFRleHQoXHJcbiAgICAgICAgICAgIHRleHQ9PntcclxuXHJcbiAgICAgICAgICAgICAgICB0ZXh0LnNldFBsYWNlaG9sZGVyKFxyXG4gICAgICAgICAgICAgICAgICAgIFwiMDEgS25vd2xlZGdlL0FJXCJcclxuICAgICAgICAgICAgICAgICk7XHJcbiAgICAgICAgICAgICAgICB0ZXh0LnNldFZhbHVlKFxyXG4gICAgICAgICAgICAgICAgdGhpcy5vcHRpb25zLnNjb3BlPT09XCJ2YXVsdFwiXHJcbiAgICAgICAgICAgICAgICA/XHJcbiAgICAgICAgICAgICAgICBcIlwiXHJcbiAgICAgICAgICAgICAgICA6IHRoaXMub3B0aW9ucy5zY29wZVxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcbiAgICAgICAgICAgICAgICB0ZXh0Lm9uQ2hhbmdlKFxyXG4gICAgICAgICAgICAgICAgICAgIHZhbHVlPT57XHJcblxyXG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLnNvdXJjZVBhdGg9dmFsdWU7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMub3B0aW9ucy5zY29wZT12YWx1ZTtcclxuXHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICApO1xyXG5cclxuICAgIH1cclxuXHJcbn1cclxuXHJcblxyXG5jb25zdHJ1Y3RvcihcclxucGx1Z2luOk9wZW5MZW5zUGx1Z2luLFxyXG5vcHRpb25zOmFueSA9IHt9LFxyXG5vblNhdmU6YW55PW51bGwsXHJcbnNvdXJjZVBhdGg6c3RyaW5nPVwiXCIsXHJcbmJsb2NrSWQ6c3RyaW5nPVwiXCJcclxuKXtcclxuXHJcbnN1cGVyKHBsdWdpbi5hcHApO1xyXG5cclxudGhpcy5zb3VyY2VQYXRoID0gc291cmNlUGF0aDtcclxuXHJcbnRoaXMuYmxvY2tJZD1ibG9ja0lkO1xyXG5cclxudGhpcy5wbHVnaW49cGx1Z2luO1xyXG5cclxudGhpcy5vcHRpb25zPXtcclxuXHJcbnNjb3BlOlwidmF1bHRcIixcclxuXHJcbmxpbWl0OjEwLFxyXG5cclxuYmFja2dyb3VuZDpcIiMyMDIwMjBcIixcclxuXHJcbmNhcmRDb2xvcjpcIiMyYTJhMmFcIixcclxuXHJcbmJhckNvbG9yOlwiI2RjODFjZlwiLFxyXG5cclxuXHJcbi4uLm9wdGlvbnNcclxuXHJcbn07XHJcbnRoaXMuc2NvcGVNb2RlID1cclxudGhpcy5vcHRpb25zLnNjb3BlPT09XCJ2YXVsdFwiXHJcbj9cclxuXCJ2YXVsdFwiXHJcbjpcclxuXCJwYXRoXCI7XHJcblxyXG50aGlzLm9uU2F2ZT1vblNhdmU7XHJcbn1cclxuXHJcblxyXG5cclxub25PcGVuKCl7XHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJBQ1RJVklUWSBNT0RBTCBPUEVOXCJcclxuKTtcclxuY29uc3Qge1xyXG5jb250ZW50RWxcclxufT10aGlzO1xyXG5cclxuXHJcbmNvbnRlbnRFbC5lbXB0eSgpO1xyXG5cclxudGhpcy5wYXRoU2V0dGluZyA9XHJcbmNvbnRlbnRFbC5jcmVhdGVEaXYoKTtcclxuXHJcbmNvbnRlbnRFbC5jcmVhdGVFbChcclxuXCJoMlwiLFxyXG57XHJcbnRleHQ6XCJJbnNlcnQgQWN0aXZpdHkgSGVhdG1hcFwiXHJcbn1cclxuKTtcclxuXHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKHRoaXMuY29udGVudEVsKVxyXG5cclxuLnNldE5hbWUoXHJcblwiU2NvcGUgVHlwZVwiXHJcbilcclxuXHJcblxyXG4uc2V0RGVzYyhcclxuXCJWYXVsdCBwYXRoLCBmb2xkZXIgb3IgZmlsZVwiXHJcbilcclxuXHJcbi5hZGREcm9wZG93bihcclxuZHJvcGRvd249PntcclxuXHJcbmRyb3Bkb3duXHJcbi5hZGRPcHRpb24oXHJcblwidmF1bHRcIixcclxuXCJFbnRpcmUgVmF1bHRcIlxyXG4pXHJcblxyXG4uYWRkT3B0aW9uKFxyXG5cInBhdGhcIixcclxuXCJDdXN0b20gUGF0aFwiXHJcbilcclxuXHJcbi5zZXRWYWx1ZShcclxudGhpcy5zY29wZU1vZGVcclxuKVxyXG5cclxuXHJcbi5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcbnRoaXMuc2NvcGVNb2RlID1cclxudmFsdWUgYXNcclxuXCJ2YXVsdFwifFwicGF0aFwiO1xyXG5cclxuaWYodmFsdWU9PT1cInZhdWx0XCIpe1xyXG5cclxudGhpcy5vcHRpb25zLnNjb3BlPVwidmF1bHRcIjtcclxuXHJcbn1cclxuZWxzZXtcclxuXHJcbmlmKHRoaXMub3B0aW9ucy5zY29wZT09PVwidmF1bHRcIil7XHJcblxyXG50aGlzLm9wdGlvbnMuc2NvcGU9XCJcIjtcclxuXHJcbn1cclxuXHJcbn1cclxuXHJcblxyXG50aGlzLnJlbmRlclBhdGhJbnB1dCgpO1xyXG59XHJcblxyXG4pO1xyXG5cclxuXHJcbn1cclxuKTtcclxuXHJcbnRoaXMucmVuZGVyUGF0aElucHV0KCk7XHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkxpbWl0XCJcclxuKVxyXG5cclxuLmFkZFRleHQoXHJcbnRleHQ9PntcclxuXHJcblxyXG50ZXh0LnNldFZhbHVlKFxyXG5TdHJpbmcodGhpcy5vcHRpb25zLmxpbWl0KVxyXG4pO1xyXG5cclxuXHJcbnRleHQub25DaGFuZ2UoXHJcbnZhbHVlPT57XHJcblxyXG50aGlzLm9wdGlvbnMubGltaXQ9XHJcbk51bWJlcih2YWx1ZSk7XHJcblxyXG59KTtcclxuXHJcblxyXG59XHJcblxyXG4pO1xyXG5cclxuXHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkNvbXBvbmVudCBCYWNrZ3JvdW5kXCJcclxuKVxyXG5cclxuLmFkZENvbG9yUGlja2VyKFxyXG5waWNrZXI9PntcclxuXHJcblxyXG5waWNrZXIuc2V0VmFsdWUoXHJcbnRoaXMub3B0aW9ucy5iYWNrZ3JvdW5kXHJcbj8/XHJcblwiIzIwMjAyMFwiXHJcbik7XHJcbnBpY2tlci5vbkNoYW5nZShcclxuKHZhbHVlKT0+e1xyXG5cclxudGhpcy5vcHRpb25zLmJhY2tncm91bmQgPSB2YWx1ZTtcclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkNhcmQgQmFja2dyb3VuZFwiXHJcbilcclxuXHJcbi5hZGRDb2xvclBpY2tlcihcclxucGlja2VyPT57XHJcblxyXG5cclxucGlja2VyLnNldFZhbHVlKFxyXG50aGlzLm9wdGlvbnMuY2FyZENvbG9yXHJcbj8/XHJcblwiIzJhMmEyYVwiXHJcbik7XHJcbnBpY2tlci5vbkNoYW5nZShcclxuKHZhbHVlKT0+e1xyXG5cclxudGhpcy5vcHRpb25zLmNhcmRDb2xvcj12YWx1ZTtcclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkhlYXQgQmFyIENvbG9yXCJcclxuKVxyXG5cclxuLmFkZENvbG9yUGlja2VyKFxyXG5waWNrZXI9PntcclxuXHJcblxyXG5waWNrZXIuc2V0VmFsdWUoXHJcbiAgICB0aGlzLm9wdGlvbnMuYmFyQ29sb3JcclxuPz9cclxuXCIjN2MzYWVkXCJcclxuKTtcclxucGlja2VyLm9uQ2hhbmdlKFxyXG4odmFsdWUpPT57XHJcblxyXG50aGlzLm9wdGlvbnMuYmFyQ29sb3I9dmFsdWU7XHJcblxyXG59XHJcblxyXG4pO1xyXG5cclxufVxyXG4pO1xyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuLmFkZEJ1dHRvbihcclxuYnV0dG9uPT57XHJcblxyXG5idXR0b25cclxuLnNldEJ1dHRvblRleHQoXHJcblwiU2F2ZVwiXHJcbilcclxuLnNldEN0YSgpXHJcbi5vbkNsaWNrKFxyXG4oKT0+e1xyXG5cclxuY29uc29sZS5sb2coXCJTQVZFIEJVVFRPTiBDTElDS1wiKTtcclxudGhpcy5zYXZlKCk7XHJcblxyXG59KTtcclxuXHJcbn1cclxuKTtcclxuXHJcblxyXG59XHJcblxyXG5zYXZlKCl7XHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJFTlRFUiBTQVZFIEZVTkNUSU9OXCJcclxuKTtcclxuXHJcbmlmKHRoaXMub25TYXZlKXtcclxuXHJcbmNvbnNvbGUubG9nKFxyXG5cIkNBTEwgT05TQVZFXCJcclxuKTtcclxuXHJcbnRoaXMub25TYXZlKFxyXG50aGlzLm9wdGlvbnNcclxuKTtcclxuXHJcbn1cclxuZWxzZXtcclxuXHJcbnRoaXMuaW5zZXJ0KCk7XHJcblxyXG59XHJcblxyXG5cclxuXHJcbnRoaXMuY2xvc2UoKTtcclxufVxyXG5cclxuaW5zZXJ0KCl7XHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJJTlNFUlQgRlVOQ1RJT05cIlxyXG4pO1xyXG5cclxuY29uc3QgdmlldyA9XHJcbnRoaXMuYXBwLndvcmtzcGFjZVxyXG4uZ2V0QWN0aXZlVmlld09mVHlwZShcclxuTWFya2Rvd25WaWV3XHJcbik7XHJcblxyXG5cclxuXHJcbmlmKCF2aWV3KXtcclxuICAgIG5ldyBOb3RpY2UoXHJcblwiTm8gYWN0aXZlIG1hcmtkb3duIGZpbGVcIlxyXG4pO1xyXG5cclxuICAgIHJldHVybjtcclxufVxyXG5cclxuY29uc3QgZWRpdG9yID1cclxudmlldy5lZGl0b3I7XHJcblxyXG5pZighdGhpcy5ibG9ja0lkKXtcclxuXHJcbiAgICB0aGlzLmJsb2NrSWQgPVxyXG4gICAgXCJmb3JnZXR0aW5nLVwiICtcclxuICAgIERhdGUubm93KCk7XHJcblxyXG59XHJcbmNvbnN0IGJsb2NrID1cclxuYFxyXG5cXGBcXGBcXGBvcGVuLWxlbnNcclxudHlwZTphY3Rpdml0eVxyXG5pZDoke3RoaXMuYmxvY2tJZH1cclxuc2NvcGU6JHt0aGlzLnNjb3BlTW9kZT09PVwidmF1bHRcIiA/IFwidmF1bHRcIiA6IHRoaXMuc291cmNlUGF0aH1cclxubGltaXQ6JHt0aGlzLm9wdGlvbnMubGltaXR9XHJcbmJhY2tncm91bmQ6JHt0aGlzLm9wdGlvbnMuYmFja2dyb3VuZH1cclxuY2FyZENvbG9yOiR7dGhpcy5vcHRpb25zLmNhcmRDb2xvcn1cclxuYmFyQ29sb3I6JHt0aGlzLm9wdGlvbnMuYmFyQ29sb3J9XHJcblxcYFxcYFxcYFxyXG5gO1xyXG5cclxuXHJcbnZpZXcuZWRpdG9yXHJcbi5yZXBsYWNlU2VsZWN0aW9uKFxyXG5ibG9ja1xyXG4pO1xyXG5cclxuXHJcbn1cclxudXBkYXRlQmxvY2soKXtcclxuXHJcbmNvbnNvbGUubG9nKFxyXG5cInVwZGF0ZSBleGlzdGluZyBoZWF0bWFwXCIsXHJcbnRoaXMub3B0aW9uc1xyXG4pO1xyXG5cclxufVxyXG5cclxuXHJcbn0iLCAiaW1wb3J0IHtcclxuICAgIE5vdGljZSxcclxuICAgIFRGaWxlXHJcbn1cclxuZnJvbSBcIm9ic2lkaWFuXCI7XHJcblxyXG5cclxuaW1wb3J0IE9wZW5MZW5zUGx1Z2luXHJcbmZyb20gXCIuLi8uLi9tYWluXCI7XHJcblxyXG5cclxuaW1wb3J0IHtcclxuICAgIEZvcmdldHRpbmdJdGVtXHJcbn1cclxuZnJvbSBcIi4uL21vZHVsZXMvRm9yZ2V0dGluZ0NhbGN1bGF0b3JcIjtcclxuXHJcblxyXG5pbXBvcnQge1xyXG4gICAgRm9yZ2V0dGluZ1JlbWluZGVyTW9kYWxcclxufVxyXG5mcm9tIFwiLi4vRm9yZ2V0dGluZ1JlbWluZGVyTW9kYWxcIjtcclxuXHJcblxyXG5cclxuZXhwb3J0IGNsYXNzIEZvcmdldHRpbmdSZW1pbmRlciB7XHJcblxyXG5cclxuICAgIHBsdWdpbiE6T3BlbkxlbnNQbHVnaW47XHJcblxyXG5cclxuICAgIHByaXZhdGUgY29udGFpbmVyITpIVE1MRWxlbWVudDtcclxuXHJcblxyXG4gICAgcHJpdmF0ZSBjdXJyZW50RGF0YTpcclxuICAgIEZvcmdldHRpbmdJdGVtW109W107XHJcblxyXG5cclxuICAgIHByaXZhdGUgY3VycmVudE9wdGlvbnM6YW55PXt9O1xyXG5cclxuXHJcbiAgICBwcml2YXRlIHNvdXJjZVBhdGg6c3RyaW5nO1xyXG5cclxuICAgIHByaXZhdGUgYmxvY2tJZDpzdHJpbmc7XHJcblxyXG5cclxuXHJcbiAgICBjb25zdHJ1Y3RvcihcclxuXHJcbiAgICAgICAgcGx1Z2luOk9wZW5MZW5zUGx1Z2luLFxyXG5cclxuICAgICAgICBzdG9yZTphbnksXHJcblxyXG4gICAgICAgIGFuYWx5dGljc01hbmFnZXI6YW55LFxyXG5cclxuICAgICAgICBzb3VyY2VQYXRoOnN0cmluZz1cIlwiLFxyXG5cclxuICAgICAgICBibG9ja0lkOnN0cmluZz1cIlwiXHJcblxyXG4gICAgKXtcclxuXHJcblxyXG4gICAgICAgIHRoaXMucGx1Z2luPXBsdWdpbjtcclxuXHJcblxyXG4gICAgICAgIHRoaXMuc291cmNlUGF0aCA9XHJcbiAgICAgICAgc291cmNlUGF0aDtcclxuXHJcbiAgICAgICAgdGhpcy5ibG9ja0lkID0gYmxvY2tJZDtcclxuXHJcblxyXG4gICAgfVxyXG5cclxuXHJcblxyXG4gICAgcmVuZGVyKFxyXG5jb250YWluZXI6SFRNTEVsZW1lbnQsXHJcbmRhdGE6Rm9yZ2V0dGluZ0l0ZW1bXSxcclxub3B0aW9uczphbnlcclxuKXtcclxudGhpcy5jb250YWluZXIgPSBjb250YWluZXI7XHJcblxyXG50aGlzLmN1cnJlbnREYXRhID0gZGF0YTtcclxuXHJcbnRoaXMuY3VycmVudE9wdGlvbnMgPSB7XHJcbiAgICAuLi5vcHRpb25zXHJcbn07XHJcblxyXG5jb250YWluZXIuZW1wdHkoKTtcclxuXHJcblxyXG5jb250YWluZXIuc3R5bGUuc2V0UHJvcGVydHkoXHJcblwiLS1vcGVubGVucy1iZ1wiLFxyXG5vcHRpb25zLmJhY2tncm91bmRcclxuKTtcclxuXHJcblxyXG5jb250YWluZXIuc3R5bGUuc2V0UHJvcGVydHkoXHJcblwiLS1vcGVubGVucy1pdGVtXCIsXHJcbm9wdGlvbnMuY2FyZENvbG9yXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IHdyYXBwZXIgPVxyXG5jb250YWluZXIuY3JlYXRlRGl2KFxyXG57XHJcbmNsczpcIm9wZW5sZW5zLWZvcmdldHRpbmdcIlxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGhlYWRlciA9XHJcbndyYXBwZXIuY3JlYXRlRGl2KFxyXG57XHJcbmNsczpcIm9wZW5sZW5zLWZvcmdldHRpbmctaGVhZGVyXCJcclxufVxyXG4pO1xyXG5cclxuXHJcbmNvbnN0IHRpdGxlID1cclxuaGVhZGVyLmNyZWF0ZUVsKFxyXG5cImgzXCIsXHJcbntcclxudGV4dDpcIlx1RDgzRVx1RERFMCBGb3JnZXR0aW5nIFJlbWluZGVyXCJcclxufVxyXG4pO1xyXG5cclxuXHJcbmNvbnN0IHNldHRpbmcgPVxyXG5oZWFkZXIuY3JlYXRlRWwoXHJcblwiYnV0dG9uXCIsXHJcbntcclxudGV4dDpcIlx1MjY5OVwiXHJcbn1cclxuKTtcclxuXHJcblxyXG5zZXR0aW5nLmFkZEV2ZW50TGlzdGVuZXIoXHJcblwiY2xpY2tcIixcclxuKCk9PntcclxuXHJcblxyXG5uZXcgRm9yZ2V0dGluZ1JlbWluZGVyTW9kYWwoXHJcblxyXG50aGlzLnBsdWdpbixcclxuXHJcbnRoaXMuY3VycmVudE9wdGlvbnMsXHJcblxyXG5hc3luYyhuZXdPcHRpb25zOmFueSk9PntcclxuXHJcblxyXG5hd2FpdCB0aGlzLnVwZGF0ZU1hcmtkb3duQmxvY2soXHJcbm5ld09wdGlvbnNcclxuKTtcclxuXHJcblxyXG59LFxyXG5cclxudGhpcy5zb3VyY2VQYXRoLFxyXG5cclxudGhpcy5ibG9ja0lkXHJcblxyXG4pXHJcblxyXG4ub3BlbigpO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxuY29uc3Qgbm90ZXMgPVxyXG5bLi4uZGF0YV1cclxuXHJcbi5zb3J0KFxyXG4oYSxiKT0+XHJcbmIuZm9yZ2V0dGluZ1Njb3JlXHJcbi1cclxuYS5mb3JnZXR0aW5nU2NvcmVcclxuKVxyXG5cclxuLnNsaWNlKFxyXG4wLFxyXG5vcHRpb25zLmxpbWl0ID8/IDEwXHJcbik7XHJcblxyXG5cclxuXHJcbmlmKG5vdGVzLmxlbmd0aD09PTApe1xyXG5cclxuXHJcbndyYXBwZXIuY3JlYXRlRWwoXHJcblwicFwiLFxyXG57XHJcbnRleHQ6XCJObyBmb3JnZXR0aW5nIGRhdGEgeWV0LlwiXHJcbn1cclxuKTtcclxuXHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5jb25zdCBtb2RlID1cclxub3B0aW9ucy5kaXNwbGF5TW9kZVxyXG4/P1xyXG5cImZpbGxcIjtcclxuXHJcblxyXG5jb25zdCBncmlkID1cclxud3JhcHBlci5jcmVhdGVEaXYoXHJcbntcclxuY2xzOlxyXG5gb3BlbmxlbnMtZm9yZ2V0dGluZy1ncmlkICR7bW9kZX1gXHJcbn1cclxuKTtcclxuXHJcbm5vdGVzLmZvckVhY2goXHJcbihub3RlKT0+e1xyXG5cclxuXHJcbmNvbnN0IGl0ZW0gPVxyXG5ncmlkLmNyZWF0ZURpdihcclxue1xyXG5jbHM6XHJcbmBvcGVubGVucy1mb3JnZXR0aW5nLWl0ZW0gJHttb2RlfWBcclxufVxyXG4pO1xyXG5cclxuXHJcblxyXG5cclxuXHJcbi8qXHJcbipcclxuKiBcdTY1ODdcdTRFRjZcdTU0MERcclxuKlxyXG4qL1xyXG5cclxuY29uc3QgdGl0bGUgPVxyXG5pdGVtLmNyZWF0ZURpdihcclxue1xyXG5jbHM6XHJcblwib3BlbmxlbnMtZm9yZ2V0dGluZy10aXRsZVwiXHJcbn1cclxuKTtcclxuXHJcblxyXG50aXRsZS5zZXRUZXh0KFxyXG5ub3RlLnRpdGxlXHJcbik7XHJcblxyXG5cclxuXHJcbnRpdGxlLmFkZEV2ZW50TGlzdGVuZXIoXHJcblwiY2xpY2tcIixcclxuKGUpPT57XHJcblxyXG5cclxuZS5zdG9wUHJvcGFnYXRpb24oKTtcclxuXHJcblxyXG50aGlzLnBsdWdpbi5hcHAud29ya3NwYWNlXHJcbi5vcGVuTGlua1RleHQoXHJcbm5vdGUucGF0aCxcclxuXCJcIixcclxuZmFsc2VcclxuKTtcclxuXHJcblxyXG59XHJcbik7XHJcblxyXG5cclxuXHJcblxyXG5cclxuXHJcbi8qXHJcbipcclxuKiBcdTkwNTdcdTVGRDhcdTYzMDdcdTY4MDdcclxuKlxyXG4qL1xyXG5cclxuXHJcbmNvbnN0IHNjb3JlID1cclxuaXRlbS5jcmVhdGVEaXYoXHJcbntcclxuY2xzOlxyXG5cIm9wZW5sZW5zLWZvcmdldHRpbmctc2NvcmVcIlxyXG59XHJcbik7XHJcblxyXG5cclxuc2NvcmUuc2V0VGV4dChcclxuU3RyaW5nKFxyXG5ub3RlLmZvcmdldHRpbmdTY29yZVxyXG4pXHJcbik7XHJcblxyXG5cclxuXHJcbnNjb3JlLmFkZEV2ZW50TGlzdGVuZXIoXHJcblwiY2xpY2tcIixcclxuKGUpPT57XHJcblxyXG5cclxuZS5zdG9wUHJvcGFnYXRpb24oKTtcclxuXHJcblxyXG5cclxubmV3IE5vdGljZShcclxuYFxyXG4ke25vdGUudGl0bGV9XHJcblxyXG5cclxuRm9yZ2V0dGluZyBSaXNrOlxyXG4ke25vdGUuZm9yZ2V0dGluZ1Njb3JlfVxyXG5cclxuXHJcbkxhc3QgUmV2aWV3OlxyXG4ke1xyXG5uZXcgRGF0ZShcclxubm90ZS5sYXN0UmV2aWV3ZWRcclxuKVxyXG4udG9Mb2NhbGVEYXRlU3RyaW5nKClcclxufVxyXG5cclxuXHJcbk9wZW4gQ291bnQ6XHJcbiR7bm90ZS5vcGVuQ291bnR9XHJcblxyXG5cclxuUmVhZGluZyBUaW1lOlxyXG4ke01hdGgucm91bmQoXHJcbm5vdGUuc3RheVRpbWUvNjBcclxuKX1cclxuIG1pbnV0ZXNcclxuYFxyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxuXHJcblxyXG5cclxuXHJcbi8qXHJcbipcclxuKiBcdTk4Q0VcdTk2NjlcdTU3MDZcdTcwQjlcclxuKlxyXG4qL1xyXG5cclxuXHJcbmNvbnN0IGRvdCA9XHJcbml0ZW0uY3JlYXRlRGl2KFxyXG57XHJcbmNsczpcclxuXCJvcGVubGVucy1yaXNrLWRvdFwiXHJcbn1cclxuKTtcclxuXHJcblxyXG5cclxuZG90LnN0eWxlLmJhY2tncm91bmQgPVxyXG50aGlzLmdldFJpc2tDb2xvcihcclxubm90ZS5mb3JnZXR0aW5nU2NvcmUsXHJcbm9wdGlvbnNcclxuKTtcclxuXHJcblxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcblxyXG5cclxufVxyXG5cclxuYXN5bmMgdXBkYXRlTWFya2Rvd25CbG9jayhcclxubmV3T3B0aW9uczphbnlcclxuKXtcclxuY29uc29sZS5sb2coXHJcblwiRk9SR0VUVElORyBVUERBVEVcIixcclxudGhpcy5zb3VyY2VQYXRoXHJcbik7XHJcblxyXG5pZighdGhpcy5zb3VyY2VQYXRoKXtcclxuXHJcbmNvbnNvbGUud2FybihcclxuXCJObyBzb3VyY2UgcGF0aFwiXHJcbik7XHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5jb25zdCBmaWxlID1cclxudGhpcy5wbHVnaW4uYXBwLnZhdWx0XHJcbi5nZXRBYnN0cmFjdEZpbGVCeVBhdGgoXHJcbnRoaXMuc291cmNlUGF0aFxyXG4pO1xyXG5cclxuXHJcbmlmKCEoZmlsZSBpbnN0YW5jZW9mIFRGaWxlKSl7XHJcblxyXG5cclxuY29uc29sZS53YXJuKFxyXG5cIkludmFsaWQgbWFya2Rvd24gZmlsZVwiXHJcbik7XHJcblxyXG5yZXR1cm47XHJcblxyXG59XHJcblxyXG5sZXQgY29udGVudCA9XHJcbmF3YWl0IHRoaXMucGx1Z2luLmFwcC52YXVsdC5yZWFkKFxyXG5maWxlXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGJsb2NrUmVnZXggPVxyXG5uZXcgUmVnRXhwKFxyXG5cImBgYG9wZW4tbGVuc1xcXFxzKnR5cGU6Zm9yZ2V0dGluZ1xcXFxzKmlkOlwiXHJcbitcclxudGhpcy5ibG9ja0lkXHJcbitcclxuXCJbXFxcXHNcXFxcU10qP2BgYFwiXHJcbik7XHJcblxyXG5cclxuY29uc3QgbmV3QmxvY2sgPVxyXG5gXHJcblxcYFxcYFxcYG9wZW4tbGVuc1xyXG50eXBlOmZvcmdldHRpbmdcclxuaWQ6JHt0aGlzLmJsb2NrSWR9XHJcbnNjb3BlOiR7bmV3T3B0aW9ucy5zY29wZX1cclxubGltaXQ6JHtuZXdPcHRpb25zLmxpbWl0fVxyXG5kaXNwbGF5TW9kZToke25ld09wdGlvbnMuZGlzcGxheU1vZGV9XHJcbmJhY2tncm91bmQ6JHtuZXdPcHRpb25zLmJhY2tncm91bmR9XHJcbmNhcmRDb2xvcjoke25ld09wdGlvbnMuY2FyZENvbG9yfVxyXG5sb3dSaXNrQ29sb3I6JHtuZXdPcHRpb25zLmxvd1Jpc2tDb2xvcn1cclxubWVkaXVtUmlza0NvbG9yOiR7bmV3T3B0aW9ucy5tZWRpdW1SaXNrQ29sb3J9XHJcbmhpZ2hSaXNrQ29sb3I6JHtuZXdPcHRpb25zLmhpZ2hSaXNrQ29sb3J9XHJcblxcYFxcYFxcYFxyXG5gO1xyXG5cclxuY29uc3QgdXBkYXRlZENvbnRlbnQgPVxyXG5jb250ZW50LnJlcGxhY2UoXHJcbmJsb2NrUmVnZXgsXHJcbm5ld0Jsb2NrLnRyaW0oKVxyXG4pO1xyXG5cclxuXHJcbmNvbnNvbGUubG9nKFxyXG5cIkJMT0NLIFVQREFURSBSRVNVTFRcIixcclxudXBkYXRlZENvbnRlbnQgIT09IGNvbnRlbnRcclxuKTtcclxuXHJcblxyXG5jb250ZW50ID0gdXBkYXRlZENvbnRlbnQ7XHJcbmF3YWl0IHRoaXMucGx1Z2luLmFwcC52YXVsdC5tb2RpZnkoXHJcbmZpbGUsXHJcbmNvbnRlbnRcclxuKTtcclxuXHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJGT1JHRVRUSU5HIEJMT0NLIFVQREFURURcIlxyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbnByaXZhdGUgZ2V0Umlza0NvbG9yKFxyXG5zY29yZTpudW1iZXIsXHJcbm9wdGlvbnM6YW55XHJcbil7XHJcblxyXG5cclxuaWYoc2NvcmU8MzApe1xyXG5cclxucmV0dXJuIChcclxub3B0aW9ucy5sb3dSaXNrQ29sb3JcclxuPz9cclxuXCIjNGFkZTgwXCJcclxuKTtcclxuXHJcbn1cclxuXHJcblxyXG5pZihzY29yZTw3MCl7XHJcblxyXG5yZXR1cm4gKFxyXG5vcHRpb25zLm1lZGl1bVJpc2tDb2xvclxyXG4/P1xyXG5cIiNmYWNjMTVcIlxyXG4pO1xyXG5cclxufVxyXG5cclxuXHJcbnJldHVybiAoXHJcbm9wdGlvbnMuaGlnaFJpc2tDb2xvclxyXG4/P1xyXG5cIiNlZjQ0NDRcIlxyXG4pO1xyXG5cclxuXHJcbn1cclxufSIsICJpbXBvcnQge1xyXG5Nb2RhbCxcclxuU2V0dGluZyxcclxuTWFya2Rvd25WaWV3LFxyXG5Ob3RpY2VcclxufVxyXG5mcm9tIFwib2JzaWRpYW5cIjtcclxuXHJcblxyXG5pbXBvcnQgT3BlbkxlbnNQbHVnaW5cclxuZnJvbSBcIi4uL21haW5cIjtcclxuXHJcbmV4cG9ydCBjbGFzcyBGb3JnZXR0aW5nUmVtaW5kZXJNb2RhbFxyXG5leHRlbmRzIE1vZGFse1xyXG5cclxuXHJcbnBsdWdpbjpPcGVuTGVuc1BsdWdpbjtcclxuXHJcblxyXG5vcHRpb25zOmFueTtcclxuXHJcbnByaXZhdGUgcGF0aFNldHRpbmchOkhUTUxFbGVtZW50O1xyXG5cclxucHJpdmF0ZSBzY29wZU1vZGU6XHJcblwidmF1bHRcIlxyXG58XHJcblwicGF0aFwiO1xyXG5cclxuXHJcbnNvdXJjZVBhdGg6c3RyaW5nO1xyXG5cclxuYmxvY2tJZDpzdHJpbmc7XHJcblxyXG5cclxub25TYXZlOmFueTtcclxuXHJcblxyXG5cclxuY29uc3RydWN0b3IoXHJcblxyXG5wbHVnaW46T3BlbkxlbnNQbHVnaW4sXHJcblxyXG5vcHRpb25zOmFueT17fSxcclxuXHJcbm9uU2F2ZTphbnk9bnVsbCxcclxuXHJcbnNvdXJjZVBhdGg6c3RyaW5nPVwiXCIsXHJcblxyXG5ibG9ja0lkOnN0cmluZz1cIlwiXHJcblxyXG4pe1xyXG5cclxuXHJcbnN1cGVyKHBsdWdpbi5hcHApO1xyXG5cclxuXHJcbnRoaXMucGx1Z2luPXBsdWdpbjtcclxuXHJcblxyXG50aGlzLnNvdXJjZVBhdGg9c291cmNlUGF0aDtcclxuXHJcbnRoaXMuYmxvY2tJZD1ibG9ja0lkO1xyXG5pZighdGhpcy5ibG9ja0lkKXtcclxuXHJcbiAgICB0aGlzLmJsb2NrSWQgPVxyXG4gICAgXCJmb3JnZXR0aW5nLVwiICtcclxuICAgIERhdGUubm93KCk7XHJcblxyXG59XHJcblxyXG5cclxudGhpcy5vblNhdmU9b25TYXZlO1xyXG5cclxuXHJcbnRoaXMub3B0aW9ucz17XHJcblxyXG5cclxuc2NvcGU6XCJ2YXVsdFwiLFxyXG5cclxubGltaXQ6MTAsXHJcblxyXG5cclxuYmFja2dyb3VuZDpcIiMyMDIwMjBcIixcclxuXHJcblxyXG5jYXJkQ29sb3I6XCIjMmEyYTJhXCIsXHJcblxyXG5cclxuZGlzcGxheU1vZGU6XCJmaWxsXCIsXHJcblxyXG5cclxubG93Umlza0NvbG9yOlwiIzRhZGU4MFwiLFxyXG5cclxuXHJcbm1lZGl1bVJpc2tDb2xvcjpcIiNmYWNjMTVcIixcclxuXHJcblxyXG5oaWdoUmlza0NvbG9yOlwiI2VmNDQ0NFwiLFxyXG5cclxuXHJcbi4uLm9wdGlvbnNcclxuXHJcbn07XHJcblxyXG5cclxuXHJcbnRoaXMuc2NvcGVNb2RlID1cclxudGhpcy5vcHRpb25zLnNjb3BlPT09XCJ2YXVsdFwiXHJcbj9cclxuXCJ2YXVsdFwiXHJcbjpcclxuXCJwYXRoXCI7XHJcblxyXG50aGlzLm9uU2F2ZT1vblNhdmU7XHJcblxyXG50aGlzLnNvdXJjZVBhdGg9c291cmNlUGF0aDtcclxuXHJcbmlmKCF0aGlzLm9wdGlvbnMuc2NvcGUpe1xyXG5cclxudGhpcy5vcHRpb25zLnNjb3BlPVwidmF1bHRcIjtcclxuXHJcbn1cclxufVxyXG5cclxuXHJcblxyXG5vbk9wZW4oKXtcclxuXHJcblxyXG5jb25zdCB7XHJcbmNvbnRlbnRFbFxyXG59PXRoaXM7XHJcblxyXG5cclxuY29udGVudEVsLmVtcHR5KCk7XHJcblxyXG5jb250ZW50RWwuY3JlYXRlRWwoXHJcblwiaDJcIixcclxue1xyXG50ZXh0OlxyXG50aGlzLnNvdXJjZVBhdGhcclxuP1xyXG5cIkVkaXQgRm9yZ2V0dGluZyBSZW1pbmRlclwiXHJcbjpcclxuXCJJbnNlcnQgRm9yZ2V0dGluZyBSZW1pbmRlclwiXHJcbn1cclxuKTtcclxudGhpcy5wYXRoU2V0dGluZyA9XHJcbmNvbnRlbnRFbC5jcmVhdGVEaXYoKTtcclxuXHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKHRoaXMuY29udGVudEVsKVxyXG5cclxuLnNldE5hbWUoXHJcblwiU2NvcGUgVHlwZVwiXHJcbilcclxuXHJcblxyXG4uc2V0RGVzYyhcclxuXCJWYXVsdCBwYXRoLCBmb2xkZXIgb3IgZmlsZVwiXHJcbilcclxuXHJcbi5hZGREcm9wZG93bihcclxuZHJvcGRvd249PntcclxuXHJcbmRyb3Bkb3duXHJcbi5hZGRPcHRpb24oXHJcblwidmF1bHRcIixcclxuXCJFbnRpcmUgVmF1bHRcIlxyXG4pXHJcblxyXG4uYWRkT3B0aW9uKFxyXG5cInBhdGhcIixcclxuXCJDdXN0b20gUGF0aFwiXHJcbilcclxuXHJcbi5zZXRWYWx1ZShcclxudGhpcy5zY29wZU1vZGVcclxuKVxyXG5cclxuXHJcbi5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcbnRoaXMuc2NvcGVNb2RlID1cclxudmFsdWUgYXNcclxuXCJ2YXVsdFwifFwicGF0aFwiO1xyXG5cclxuaWYodmFsdWU9PT1cInZhdWx0XCIpe1xyXG5cclxudGhpcy5vcHRpb25zLnNjb3BlPVwidmF1bHRcIjtcclxuXHJcbn1cclxuZWxzZXtcclxuXHJcbmlmKHRoaXMub3B0aW9ucy5zY29wZT09PVwidmF1bHRcIil7XHJcblxyXG50aGlzLm9wdGlvbnMuc2NvcGU9XCJcIjtcclxuXHJcbn1cclxuXHJcbn1cclxuXHJcblxyXG50aGlzLnJlbmRlclBhdGhJbnB1dCgpO1xyXG59XHJcblxyXG4pO1xyXG5cclxuXHJcbn1cclxuKTtcclxuXHJcbnRoaXMucmVuZGVyUGF0aElucHV0KCk7XHJcblxyXG5cclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkxpbWl0XCJcclxuKVxyXG5cclxuLmFkZFRleHQoXHJcbnRleHQ9PntcclxuXHJcblxyXG50ZXh0LnNldFZhbHVlKFxyXG5TdHJpbmcoXHJcbnRoaXMub3B0aW9ucy5saW1pdFxyXG4pXHJcbik7XHJcblxyXG5cclxudGV4dC5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcblxyXG50aGlzLm9wdGlvbnMubGltaXQgPVxyXG5OdW1iZXIodmFsdWUpO1xyXG5cclxuXHJcbn0pO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5uZXcgU2V0dGluZyhjb250ZW50RWwpXHJcblxyXG4uc2V0TmFtZShcclxuXCJEaXNwbGF5IE1vZGVcIlxyXG4pXHJcblxyXG4uc2V0RGVzYyhcclxuXCJDb21wb25lbnQgbGF5b3V0IHN0eWxlXCJcclxuKVxyXG5cclxuLmFkZERyb3Bkb3duKFxyXG5kcm9wZG93bj0+e1xyXG5cclxuXHJcbmRyb3Bkb3duXHJcblxyXG4uYWRkT3B0aW9uKFxyXG5cImNvbXBhY3RcIixcclxuXCJDb21wYWN0XCJcclxuKVxyXG5cclxuLmFkZE9wdGlvbihcclxuXCJmaWxsXCIsXHJcblwiRmlsbFwiXHJcbilcclxuXHJcblxyXG4uc2V0VmFsdWUoXHJcbnRoaXMub3B0aW9ucy5kaXNwbGF5TW9kZVxyXG4pXHJcblxyXG5cclxuLm9uQ2hhbmdlKFxyXG52YWx1ZT0+e1xyXG5cclxuXHJcbnRoaXMub3B0aW9ucy5kaXNwbGF5TW9kZT12YWx1ZTtcclxuXHJcblxyXG59XHJcblxyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxubmV3IFNldHRpbmcoY29udGVudEVsKVxyXG5cclxuLnNldE5hbWUoXHJcblwiQ29tcG9uZW50IEJhY2tncm91bmRcIlxyXG4pXHJcblxyXG4uYWRkQ29sb3JQaWNrZXIoXHJcbnBpY2tlcj0+e1xyXG5cclxuXHJcbnBpY2tlci5zZXRWYWx1ZShcclxudGhpcy5vcHRpb25zLmJhY2tncm91bmRcclxuKTtcclxuXHJcblxyXG5waWNrZXIub25DaGFuZ2UoXHJcbnZhbHVlPT57XHJcblxyXG5cclxudGhpcy5vcHRpb25zLmJhY2tncm91bmQ9dmFsdWU7XHJcblxyXG5cclxufSk7XHJcblxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcblxyXG5cclxuXHJcblxyXG5uZXcgU2V0dGluZyhjb250ZW50RWwpXHJcblxyXG4uc2V0TmFtZShcclxuXCJDYXJkIEJhY2tncm91bmRcIlxyXG4pXHJcblxyXG4uYWRkQ29sb3JQaWNrZXIoXHJcbnBpY2tlcj0+e1xyXG5cclxuXHJcbnBpY2tlci5zZXRWYWx1ZShcclxudGhpcy5vcHRpb25zLmNhcmRDb2xvclxyXG4pO1xyXG5cclxuXHJcbnBpY2tlci5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcblxyXG50aGlzLm9wdGlvbnMuY2FyZENvbG9yPXZhbHVlO1xyXG5cclxuXHJcbn0pO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5uZXcgU2V0dGluZyhjb250ZW50RWwpXHJcblxyXG4uc2V0TmFtZShcclxuXCJMb3cgUmlzayBDb2xvclwiXHJcbilcclxuXHJcbi5hZGRDb2xvclBpY2tlcihcclxucGlja2VyPT57XHJcblxyXG5cclxucGlja2VyLnNldFZhbHVlKFxyXG50aGlzLm9wdGlvbnMubG93Umlza0NvbG9yXHJcbik7XHJcblxyXG5cclxucGlja2VyLm9uQ2hhbmdlKFxyXG52YWx1ZT0+e1xyXG5cclxuXHJcbnRoaXMub3B0aW9ucy5sb3dSaXNrQ29sb3I9dmFsdWU7XHJcblxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcblxyXG59XHJcblxyXG4pO1xyXG5cclxubmV3IFNldHRpbmcoY29udGVudEVsKVxyXG5cclxuLnNldE5hbWUoXHJcblwiTWVkaXVtIFJpc2sgQ29sb3JcIlxyXG4pXHJcblxyXG4uYWRkQ29sb3JQaWNrZXIoXHJcbnBpY2tlcj0+e1xyXG5cclxuXHJcbnBpY2tlci5zZXRWYWx1ZShcclxudGhpcy5vcHRpb25zLm1lZGl1bVJpc2tDb2xvclxyXG4pO1xyXG5cclxuXHJcbnBpY2tlci5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcblxyXG50aGlzLm9wdGlvbnMubWVkaXVtUmlza0NvbG9yPXZhbHVlO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcbm5ldyBTZXR0aW5nKGNvbnRlbnRFbClcclxuXHJcbi5zZXROYW1lKFxyXG5cIkhpZ2ggUmlzayBDb2xvclwiXHJcbilcclxuXHJcbi5hZGRDb2xvclBpY2tlcihcclxucGlja2VyPT57XHJcblxyXG5cclxucGlja2VyLnNldFZhbHVlKFxyXG50aGlzLm9wdGlvbnMuaGlnaFJpc2tDb2xvclxyXG4pO1xyXG5cclxuXHJcbnBpY2tlci5vbkNoYW5nZShcclxudmFsdWU9PntcclxuXHJcblxyXG50aGlzLm9wdGlvbnMuaGlnaFJpc2tDb2xvcj12YWx1ZTtcclxuXHJcblxyXG59XHJcblxyXG4pO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxuXHJcblxyXG5uZXcgU2V0dGluZyhjb250ZW50RWwpXHJcblxyXG4uYWRkQnV0dG9uKFxyXG5idXR0b249PntcclxuXHJcblxyXG5idXR0b25cclxuLnNldEJ1dHRvblRleHQoXHJcblwiU2F2ZVwiXHJcbilcclxuXHJcbi5zZXRDdGEoKVxyXG5cclxuLm9uQ2xpY2soXHJcbigpPT57XHJcbnRoaXMuc2F2ZSgpO1xyXG5cclxuXHJcbn1cclxuXHJcbik7XHJcblxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcblxyXG5zYXZlKCl7XHJcblxyXG5cclxuaWYodGhpcy5vblNhdmUpe1xyXG5cclxuXHJcbnRoaXMub25TYXZlKFxyXG50aGlzLm9wdGlvbnNcclxuKTtcclxuXHJcblxyXG59XHJcblxyXG5cclxuZWxzZXtcclxuXHJcblxyXG5jb25zdCB2aWV3ID1cclxudGhpcy5hcHAud29ya3NwYWNlXHJcbi5nZXRBY3RpdmVWaWV3T2ZUeXBlKFxyXG5NYXJrZG93blZpZXdcclxuKTtcclxuXHJcblxyXG5cclxuaWYoIXZpZXcpe1xyXG5cclxubmV3IE5vdGljZShcclxuXCJObyBhY3RpdmUgbWFya2Rvd24gZmlsZVwiXHJcbik7XHJcblxyXG5yZXR1cm47XHJcblxyXG5cclxufVxyXG5jb25zdCBlZGl0b3IgPVxyXG52aWV3LmVkaXRvcjtcclxuXHJcbmlmKCF0aGlzLmJsb2NrSWQpe1xyXG5cclxuICAgIHRoaXMuYmxvY2tJZCA9XHJcbiAgICBcImZvcmdldHRpbmctXCIgK1xyXG4gICAgRGF0ZS5ub3coKTtcclxuXHJcbn1cclxuXHJcbmNvbnN0IGJsb2NrID1cclxuXHJcbmBcclxuXFxgXFxgXFxgb3Blbi1sZW5zXHJcbnR5cGU6Zm9yZ2V0dGluZ1xyXG5pZDoke3RoaXMuYmxvY2tJZH1cclxuc2NvcGU6JHt0aGlzLm9wdGlvbnMuc2NvcGV9XHJcbmxpbWl0OiR7dGhpcy5vcHRpb25zLmxpbWl0fVxyXG5kaXNwbGF5TW9kZToke3RoaXMub3B0aW9ucy5kaXNwbGF5TW9kZX1cclxuYmFja2dyb3VuZDoke3RoaXMub3B0aW9ucy5iYWNrZ3JvdW5kfVxyXG5jYXJkQ29sb3I6JHt0aGlzLm9wdGlvbnMuY2FyZENvbG9yfVxyXG5sb3dSaXNrQ29sb3I6JHt0aGlzLm9wdGlvbnMubG93Umlza0NvbG9yfVxyXG5tZWRpdW1SaXNrQ29sb3I6JHt0aGlzLm9wdGlvbnMubWVkaXVtUmlza0NvbG9yfVxyXG5oaWdoUmlza0NvbG9yOiR7dGhpcy5vcHRpb25zLmhpZ2hSaXNrQ29sb3J9XHJcblxcYFxcYFxcYFxyXG5gO1xyXG5cclxudmlldy5lZGl0b3JcclxuLnJlcGxhY2VTZWxlY3Rpb24oXHJcbmJsb2NrXHJcbik7XHJcblxyXG5cclxuXHJcbn1cclxuXHJcbnRoaXMuY2xvc2UoKTtcclxufVxyXG5cclxucmVuZGVyUGF0aElucHV0KCl7XHJcblxyXG4gICAgaWYodGhpcy5wYXRoU2V0dGluZyl7XHJcblxyXG4gICAgICAgIHRoaXMucGF0aFNldHRpbmcuZW1wdHkoKTtcclxuXHJcbiAgICB9XHJcblxyXG5cclxuICAgIGlmKFxyXG4gICAgICAgIHRoaXMuc2NvcGVNb2RlPT09XCJwYXRoXCJcclxuICAgICl7XHJcblxyXG4gICAgICAgIG5ldyBTZXR0aW5nKFxyXG4gICAgICAgICAgICB0aGlzLnBhdGhTZXR0aW5nXHJcbiAgICAgICAgKVxyXG5cclxuICAgICAgICAuc2V0TmFtZShcclxuICAgICAgICAgICAgXCJSZWxhdGl2ZSBQYXRoXCJcclxuICAgICAgICApXHJcblxyXG4gICAgICAgIC5zZXREZXNjKFxyXG4gICAgICAgICAgICBcIkZvbGRlciBvciBmaWxlIHBhdGggaW5zaWRlIHlvdXIgdmF1bHRcIlxyXG4gICAgICAgIClcclxuXHJcbiAgICAgICAgLmFkZFRleHQoXHJcbiAgICAgICAgICAgIHRleHQ9PntcclxuXHJcblxyXG4gICAgICAgICAgICAgICAgdGV4dC5zZXRQbGFjZWhvbGRlcihcclxuICAgICAgICAgICAgICAgICAgICBcIjAxIEtub3dsZWRnZS9BSVwiXHJcbiAgICAgICAgICAgICAgICApO1xyXG5cclxuXHJcbiAgICAgICAgICAgICAgICB0ZXh0LnNldFZhbHVlKFxyXG4gICAgICAgICAgICAgICAgICAgIHRoaXMub3B0aW9ucy5zY29wZT09PVwidmF1bHRcIlxyXG4gICAgICAgICAgICAgICAgICAgID9cclxuICAgICAgICAgICAgICAgICAgICBcIlwiXHJcbiAgICAgICAgICAgICAgICAgICAgOlxyXG4gICAgICAgICAgICAgICAgICAgIHRoaXMub3B0aW9ucy5zY29wZVxyXG4gICAgICAgICAgICAgICAgKTtcclxuXHJcblxyXG4gICAgICAgICAgICAgICAgdGV4dC5vbkNoYW5nZShcclxuICAgICAgICAgICAgICAgICAgICB2YWx1ZT0+e1xyXG5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMub3B0aW9ucy5zY29wZT12YWx1ZTtcclxuXHJcblxyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgICk7XHJcblxyXG5cclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICk7XHJcblxyXG4gICAgfVxyXG5cclxufVxyXG5cclxuXHJcbn0iLCAiaW1wb3J0IHtcclxuQWN0aXZpdHlIZWF0bWFwXHJcbn1cclxuZnJvbSBcIi4vc3JjL2NvbXBvbmVudHMvQWN0aXZpdHlIZWF0bWFwXCI7XHJcblxyXG5pbXBvcnQge1xyXG5NYXJrZG93blBvc3RQcm9jZXNzb3JDb250ZXh0XHJcbn1cclxuZnJvbSBcIm9ic2lkaWFuXCI7XHJcblxyXG5pbXBvcnQge1xyXG5Gb3JnZXR0aW5nUmVtaW5kZXJcclxufVxyXG5mcm9tIFwiLi9zcmMvY29tcG9uZW50cy9Gb3JnZXR0aW5nUmVtaW5kZXJcIjtcclxuXHJcblxyXG5cclxuZXhwb3J0IGNsYXNzIE9wZW5MZW5zUmVuZGVyZXJ7XHJcblxyXG5cclxucGx1Z2luOmFueTtcclxuXHJcblxyXG5jb25zdHJ1Y3RvcihwbHVnaW46YW55KXtcclxuXHJcbnRoaXMucGx1Z2luPXBsdWdpbjtcclxuXHJcbn1cclxuXHJcblxyXG5cclxucHJpdmF0ZSBwYXJzZShcclxuc291cmNlOnN0cmluZ1xyXG4pe1xyXG5cclxuY29uc3QgY29uZmlnOmFueT17fTtcclxuXHJcblxyXG5zb3VyY2VcclxuLnNwbGl0KFwiXFxuXCIpXHJcbi5mb3JFYWNoKFxyXG4obGluZTpzdHJpbmcpPT57XHJcblxyXG5cclxuY29uc3QgW1xyXG5rZXksXHJcbnZhbHVlXHJcbl09XHJcbmxpbmVcclxuLnNwbGl0KFwiOlwiKVxyXG4ubWFwKFxyXG54PT54LnRyaW0oKVxyXG4pO1xyXG5cclxuXHJcbmlmKGtleSAmJiB2YWx1ZSl7XHJcblxyXG5jb25maWdba2V5XT12YWx1ZTtcclxuXHJcbn1cclxuXHJcblxyXG59KTtcclxuXHJcblxyXG5yZXR1cm4gY29uZmlnO1xyXG5cclxufVxyXG5cclxuXHJcblxyXG5yZWdpc3Rlcigpe1xyXG5cclxuXHJcbnRoaXMucGx1Z2luLnJlZ2lzdGVyTWFya2Rvd25Db2RlQmxvY2tQcm9jZXNzb3IoXHJcblxyXG5cIm9wZW4tbGVuc1wiLFxyXG5cclxuYXN5bmMoXHJcbnNvdXJjZTpzdHJpbmcsXHJcbmVsOkhUTUxFbGVtZW50LFxyXG5jdHg6TWFya2Rvd25Qb3N0UHJvY2Vzc29yQ29udGV4dFxyXG4pPT57XHJcbmNvbnNvbGUubG9nKFxyXG5cIkJMT0NLIFNPVVJDRSBQQVRIXCIsXHJcbmN0eC5zb3VyY2VQYXRoXHJcbik7XHJcblxyXG5jb25zdCBjb25maWcgPVxyXG50aGlzLnBhcnNlKHNvdXJjZSk7XHJcbmNvbnNvbGUubG9nKFxyXG5cIk9QRU4gTEVOUyBSQVcgQ09ORklHXCIsXHJcbnNvdXJjZVxyXG4pO1xyXG5cclxuXHJcbmNvbnNvbGUubG9nKFxyXG5cIk9QRU4gTEVOUyBQQVJTRUQgQ09ORklHXCIsXHJcbmNvbmZpZ1xyXG4pO1xyXG5cclxuXHJcbmlmKFxyXG5jb25maWcudHlwZT09PVwiYWN0aXZpdHlcIlxyXG4pe1xyXG5cclxuXHJcbmNvbnN0IGZpbGVzID1cclxudGhpcy5wbHVnaW4uc2NvcGVSZXNvbHZlci5yZXNvbHZlKFxyXG4gICAgY29uZmlnLnNjb3BlID8/IFwidmF1bHRcIlxyXG4pO1xyXG5cclxuXHJcbmNvbnN0IGRhdGEgPVxyXG5hd2FpdCB0aGlzLnBsdWdpbi5hbmFseXRpY3NcclxuLmdldEFjdGl2aXR5KFxyXG5maWxlc1xyXG4pO1xyXG5cclxuXHJcblxyXG5jb25zdCBvcHRpb25zID0ge1xyXG5cclxuXHJcbnNjb3BlOlxyXG5jb25maWcuc2NvcGUgPz8gXCJ2YXVsdFwiLFxyXG5cclxubGltaXQ6TnVtYmVyKGNvbmZpZy5saW1pdCA/PyAxMCksXHJcblxyXG5iYWNrZ3JvdW5kOlxyXG5jb25maWcuYmFja2dyb3VuZCA/PyBcIiMyMDIwMjBcIixcclxuXHJcbmNhcmRDb2xvcjpcclxuY29uZmlnLmNhcmRDb2xvciA/PyBcIiMyYTJhMmFcIixcclxuXHJcbmJhckNvbG9yOlxyXG5jb25maWcuYmFyQ29sb3IgPz8gXCIjZGM4MWNmXCIsXHJcblxyXG5cclxufTtcclxuXHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJPUEVOIExFTlMgRklOQUwgT1BUSU9OU1wiLFxyXG5vcHRpb25zXHJcbik7XHJcblxyXG5jb25zb2xlLmxvZyhcclxuXCJQQVNTSU5HIFNPVVJDRSBQQVRIXCIsXHJcbmN0eC5zb3VyY2VQYXRoXHJcbik7XHJcbm5ldyBBY3Rpdml0eUhlYXRtYXAoXHJcblxyXG50aGlzLnBsdWdpbixcclxuXHJcbnRoaXMucGx1Z2luLmFuYWx5dGljc1N0b3JlLFxyXG5cclxudGhpcy5wbHVnaW4uYW5hbHl0aWNzTWFuYWdlcixcclxuXHJcbmN0eC5zb3VyY2VQYXRoXHJcblxyXG4pXHJcblxyXG4ucmVuZGVyKFxyXG5lbCxcclxuZGF0YSxcclxub3B0aW9uc1xyXG4pO1xyXG5cclxuXHJcblxyXG59XHJcblxyXG5pZihcclxuY29uZmlnLnR5cGU9PT1cImZvcmdldHRpbmdcIlxyXG4pe1xyXG5cclxuY29uc3QgZmlsZXMgPVxyXG50aGlzLnBsdWdpbi5zY29wZVJlc29sdmVyLnJlc29sdmUoXHJcbiAgICBjb25maWcuc2NvcGUgPz8gXCJ2YXVsdFwiXHJcbik7XHJcblxyXG5cclxuXHJcbmNvbnN0IGRhdGEgPVxyXG5hd2FpdCB0aGlzLnBsdWdpbi5hbmFseXRpY3NcclxuLmdldEZvcmdldHRpbmdEYXRhKFxyXG5maWxlc1xyXG4pO1xyXG5cclxuXHJcblxyXG5jb25zdCBvcHRpb25zID0ge1xyXG5cclxuXHJcbnNjb3BlOlxyXG5jb25maWcuc2NvcGUgPz8gXCJ2YXVsdFwiLFxyXG5cclxuXHJcbmxpbWl0OlxyXG5OdW1iZXIoXHJcbmNvbmZpZy5saW1pdCA/PyAxMFxyXG4pLFxyXG5cclxuZGlzcGxheU1vZGU6XHJcbmNvbmZpZy5kaXNwbGF5TW9kZSA/PyBcImZpbGxcIixcclxuXHJcbmJhY2tncm91bmQ6XHJcbmNvbmZpZy5iYWNrZ3JvdW5kXHJcbj8/XHJcblwiIzIwMjAyMFwiLFxyXG5cclxuXHJcbmNhcmRDb2xvcjpcclxuY29uZmlnLmNhcmRDb2xvclxyXG4/P1xyXG5cIiMyYTJhMmFcIixcclxuXHJcblxyXG5sb3dSaXNrQ29sb3I6XHJcbmNvbmZpZy5sb3dSaXNrQ29sb3IgPz8gXCIjNGFkZTgwXCIsXHJcblxyXG5cclxuXHJcbm1lZGl1bVJpc2tDb2xvcjpcclxuY29uZmlnLm1lZGl1bVJpc2tDb2xvciA/PyBcIiNmYWNjMTVcIixcclxuXHJcblxyXG5cclxuaGlnaFJpc2tDb2xvcjpcclxuY29uZmlnLmhpZ2hSaXNrQ29sb3IgPz8gXCIjZWY0NDQ0XCJcclxuXHJcblxyXG59O1xyXG5cclxuXHJcblxyXG5uZXcgRm9yZ2V0dGluZ1JlbWluZGVyKFxyXG5cclxudGhpcy5wbHVnaW4sXHJcblxyXG50aGlzLnBsdWdpbi5hbmFseXRpY3NTdG9yZSxcclxuXHJcbnRoaXMucGx1Z2luLmFuYWx5dGljc01hbmFnZXIsXHJcblxyXG5jdHguc291cmNlUGF0aCxcclxuXHJcbmNvbmZpZy5pZFxyXG5cclxuKVxyXG5cclxuLnJlbmRlcihcclxuXHJcbmVsLFxyXG5cclxuZGF0YSxcclxuXHJcbm9wdGlvbnNcclxuXHJcbik7XHJcblxyXG5cclxufVxyXG5cclxufVxyXG5cclxuKTtcclxuXHJcblxyXG59XHJcblxyXG5cclxufSIsICJpbXBvcnQge1xyXG5BcHAsXHJcblRGaWxlLFxyXG5URm9sZGVyXHJcbn0gZnJvbSBcIm9ic2lkaWFuXCI7XHJcblxyXG5cclxuZXhwb3J0IGNsYXNzIFNjb3BlUmVzb2x2ZXIge1xyXG5cclxuXHJcbmFwcDpBcHA7XHJcblxyXG5cclxuY29uc3RydWN0b3IoXHJcbmFwcDpBcHBcclxuKXtcclxuXHJcbnRoaXMuYXBwPWFwcDtcclxuXHJcbn1cclxuXHJcblxyXG5cclxuLyoqXHJcbiAqIFx1NjgzOVx1NjM2RVx1OERFRlx1NUY4NFx1ODNCN1x1NTNENlx1NjU4N1x1NEVGNlxyXG4gKi9cclxucmVzb2x2ZShcclxuc2NvcGU6c3RyaW5nfHN0cmluZ1tdXHJcbik6VEZpbGVbXXtcclxuXHJcblxyXG5jb25zdCBmaWxlcyA9XHJcbnRoaXMuYXBwLnZhdWx0XHJcbi5nZXRNYXJrZG93bkZpbGVzKCk7XHJcblxyXG5cclxuXHJcbmlmKFxyXG5zY29wZT09PVwidmF1bHRcIlxyXG4pe1xyXG5cclxucmV0dXJuIGZpbGVzO1xyXG5cclxufVxyXG5cclxuXHJcblxyXG5jb25zdCBzY29wZXMgPVxyXG5BcnJheS5pc0FycmF5KHNjb3BlKVxyXG4/XHJcbnNjb3BlXHJcbjpcclxuW3Njb3BlXTtcclxuXHJcblxyXG5cclxucmV0dXJuIGZpbGVzLmZpbHRlcihcclxuZmlsZT0+e1xyXG5cclxuXHJcbnJldHVybiBzY29wZXMuc29tZShcclxucGF0aD0+e1xyXG5cclxuXHJcbi8vIFx1NjU4N1x1NEVGNlx1NTMzOVx1OTE0RFxyXG5cclxuaWYoXHJcbmZpbGUucGF0aD09PXBhdGhcclxuKXtcclxuXHJcbnJldHVybiB0cnVlO1xyXG5cclxufVxyXG5cclxuXHJcblxyXG4vLyBcdTY1ODdcdTRFRjZcdTU5MzlcdTUzMzlcdTkxNERcclxuXHJcbmlmKFxyXG5maWxlLnBhdGhcclxuLnN0YXJ0c1dpdGgoXHJcbnBhdGgrXCIvXCJcclxuKVxyXG4pe1xyXG5cclxucmV0dXJuIHRydWU7XHJcblxyXG59XHJcblxyXG5cclxucmV0dXJuIGZhbHNlO1xyXG5cclxuXHJcbn1cclxuKTtcclxuXHJcblxyXG59XHJcbik7XHJcblxyXG5cclxufVxyXG5cclxuXHJcbn0iLCAiaW1wb3J0IHtQbHVnaW59IGZyb20gXCJvYnNpZGlhblwiO1xyXG5pbXBvcnQge1N0b3JhZ2VNYW5hZ2VyfSBmcm9tIFwiLi9zdG9yYWdlXCI7XHJcbmV4cG9ydCBpbnRlcmZhY2UgRmlsZUFjdGl2aXR5IHtcclxuXHJcblxyXG5wYXRoOnN0cmluZztcclxuXHJcblxyXG5vcGVuQ291bnQ6bnVtYmVyO1xyXG5cclxuXHJcbmVkaXRDb3VudD86bnVtYmVyO1xyXG5cclxuXHJcbnRvdGFsQWN0aXZlVGltZTpudW1iZXI7XHJcblxyXG5cclxubGFzdE9wZW5lZDpudW1iZXI7XHJcblxyXG5cclxubGFzdEVkaXRlZD86bnVtYmVyO1xyXG5cclxuXHJcbmNyZWF0ZWQ6bnVtYmVyO1xyXG5cclxucmV2aWV3Q291bnQ/Om51bWJlcjtcclxuXHJcbmxhc3RSZXZpZXdlZD86bnVtYmVyO1xyXG5cclxubWVtb3J5U3RyZW5ndGg/Om51bWJlcjtcclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcbmV4cG9ydCBpbnRlcmZhY2UgQWN0aXZpdHlEYXRhYmFzZSB7XHJcblxyXG4gICAgXHJcblxyXG5cclxuW3BhdGg6c3RyaW5nXTpcclxuRmlsZUFjdGl2aXR5O1xyXG5cclxuXHJcbn1cclxuXHJcblxyXG5cclxuZXhwb3J0IGNsYXNzIEFuYWx5dGljc1N0b3Jle1xyXG5cclxuXHJcbnBsdWdpbjpQbHVnaW47XHJcblxyXG5cclxuZGF0YTpBY3Rpdml0eURhdGFiYXNlPXt9O1xyXG5cclxuc3RvcmFnZTogU3RvcmFnZU1hbmFnZXI7XHJcblxyXG5cclxuXHJcblxyXG5cclxuY29uc3RydWN0b3IoXHJcbnBsdWdpbjpQbHVnaW4sXHJcbnN0b3JhZ2U6U3RvcmFnZU1hbmFnZXJcclxuKXtcclxuXHJcbnRoaXMucGx1Z2luPXBsdWdpbjtcclxudGhpcy5zdG9yYWdlPXN0b3JhZ2U7XHJcblxyXG59XHJcblxyXG5cclxuXHJcbmFzeW5jIGxvYWQoKXtcclxuXHJcblxyXG5jb25zdCBzYXZlZCA9XHJcbnRoaXMuc3RvcmFnZS5nZXREYXRhKCk7XHJcblxyXG5cclxudGhpcy5kYXRhID1cclxuc2F2ZWQ/Lm5vdGVzXHJcbj8/XHJcbnt9O1xyXG5cclxuXHJcbn1cclxuXHJcblxyXG5cclxuYXN5bmMgc2F2ZSgpe1xyXG5cclxuXHJcbmF3YWl0IHRoaXMucGx1Z2luLnNhdmVEYXRhKHtcclxuXHJcbmFuYWx5dGljczpcclxudGhpcy5kYXRhXHJcblxyXG59KTtcclxuXHJcblxyXG59XHJcblxyXG5cclxuXHJcbmFzeW5jIHVwZGF0ZShcclxucGF0aDpzdHJpbmcsXHJcbmNoYW5nZXM6UGFydGlhbDxGaWxlQWN0aXZpdHk+XHJcbil7XHJcblxyXG5cclxuY29uc3Qgb2xkID1cclxudGhpcy5kYXRhW3BhdGhdXHJcbnx8XHJcbntcclxuXHJcbnBhdGgsXHJcblxyXG5vcGVuQ291bnQ6MCxcclxuXHJcbmVkaXRDb3VudDowLFxyXG5cclxudG90YWxBY3RpdmVUaW1lOjAsXHJcblxyXG5sYXN0T3BlbmVkOjAsXHJcblxyXG5sYXN0RWRpdGVkOjAsXHJcblxyXG5jcmVhdGVkOkRhdGUubm93KCksXHJcblxyXG5yZXZpZXdDb3VudDowLFxyXG5cclxubGFzdFJldmlld2VkOjAsXHJcblxyXG5tZW1vcnlTdHJlbmd0aDowXHJcblxyXG5cclxufTtcclxuXHJcblxyXG5cclxudGhpcy5kYXRhW3BhdGhdPXtcclxuLi4ub2xkLFxyXG4uLi5jaGFuZ2VzXHJcbn07XHJcblxyXG5cclxuXHJcbmF3YWl0IHRoaXMuc2F2ZSgpO1xyXG5cclxuXHJcblxyXG5cclxufVxyXG5cclxuXHJcblxyXG5cclxuXHJcblxyXG5cclxufSJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBQUFBLG1CQUF1QjtBQUN2QixJQUFBQSxtQkFBcUM7OztBQ0c5QixJQUFNLGlCQUFOLE1BQXFCO0FBQUEsRUFPM0IsWUFBWSxRQUFlO0FBRTFCLFNBQUssU0FBUztBQUVkLFNBQUssT0FBTztBQUFBLE1BQ1gsT0FBTSxDQUFDO0FBQUEsSUFDUjtBQUFBLEVBRUQ7QUFBQSxFQUdBLE1BQU0sT0FBTTtBQUdaLFVBQU0sWUFBWSxNQUFNLEtBQUssT0FBTyxTQUFTO0FBRzdDLFFBQUcsV0FBVTtBQUVaLFdBQUssT0FBTztBQUVOLGFBQU87QUFBQSxRQUNmLEtBQUssS0FBSztBQUFBLE1BQ1YsRUFDQztBQUFBLFFBQ0QsQ0FBQyxTQUFXO0FBcENaO0FBdUNBLGVBQUssZUFDTCxVQUFLLGdCQUFMLFlBRUE7QUFJQSxlQUFLLGdCQUNMLFVBQUssaUJBQUwsWUFFQTtBQUlBLGVBQUssa0JBQ0wsVUFBSyxtQkFBTCxZQUVBO0FBQUEsUUFJQTtBQUFBLE1BQ0E7QUFHQSxZQUFNLEtBQUssS0FBSztBQUFBLElBRWYsT0FDSTtBQUVILFlBQU0sS0FBSyxLQUFLO0FBQUEsSUFFakI7QUFBQSxFQUVEO0FBQUEsRUFJQyxNQUFNLE9BQU07QUFDTCxZQUFRLElBQUksdUJBQXVCO0FBRXpDLFVBQU0sS0FBSyxPQUFPLFNBQVMsS0FBSyxJQUFJO0FBQUEsRUFFckM7QUFBQSxFQUlBLFVBQVM7QUFFUixXQUFPLEtBQUs7QUFBQSxFQUViO0FBQUEsRUFJQSxNQUFNLFdBQVcsTUFBWTtBQUU1QixRQUFHLENBQUMsS0FBSyxLQUFLLE1BQU0sSUFBSSxHQUFFO0FBR3pCLFdBQUssS0FBSyxNQUFNLElBQUksSUFBSTtBQUFBLFFBRXZCO0FBQUEsUUFFQSxXQUFVO0FBQUEsUUFFVixpQkFBZ0I7QUFBQSxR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QUFBQSxJQUNOO0FBQ0EsVUFBTSxLQUFLLFFBQVEsaUJBQWlCO0FBRXJDLFNBQUssUUFBUSxNQUFNO0FBRW5CLFNBQUs7QUFBQSxNQUNOLElBQUk7QUFBQSxRQUNILEtBQUs7QUFBQSxRQUNMO0FBQUEsTUFDRDtBQUFBLElBQ0Q7QUFDUSxTQUFLLFlBQ2IsSUFBSTtBQUFBLE1BQ0osS0FBSyxJQUFJO0FBQUEsTUFDVDtBQUFBLElBQ0E7QUFFSSxTQUFLO0FBQUEsTUFFVDtBQUFBLE1BRUEsQ0FBQyxTQUNELElBQUk7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUVBO0FBQ0ksU0FBSyxXQUFXO0FBQUEsTUFFcEIsSUFBRztBQUFBLE1BRUgsTUFBSztBQUFBLE1BRUwsVUFBUyxZQUFTO0FBR2xCLGNBQU0sT0FDTixLQUFLLElBQUksVUFDUixRQUFRLElBQUk7QUFJYixjQUFNLEtBQUssYUFBYTtBQUFBLFVBRXhCLE1BQUs7QUFBQSxVQUVMLFFBQU87QUFBQSxRQUVQLENBQUM7QUFBQSxNQUdEO0FBQUEsSUFFQSxDQUFDO0FBQ0csU0FBSyxXQUFXO0FBQUEsTUFFcEIsSUFBRztBQUFBLE1BRUgsTUFBSztBQUFBLE1BRUwsVUFBUyxZQUFTO0FBNUxsQjtBQThMQSxjQUFNLEtBQUssVUFBVSxRQUFRO0FBRTdCLGFBQUssa0JBQ0wsVUFBSyxtQkFBTCxZQUNBLElBQUk7QUFBQSxVQUNKO0FBQUEsVUFDQSxLQUFLO0FBQUEsUUFDTDtBQUNBLGNBQU0sS0FBSyxlQUFlLEtBQUs7QUFFL0IsYUFBSyxJQUFJLFVBQ1IsZ0JBQWdCLFVBQVUsRUFDMUI7QUFBQSxVQUNELENBQUMsU0FBTztBQUVKLGtCQUFNLE9BQVcsS0FBSztBQUV0QixnQkFBRyxLQUFLLGFBQVk7QUFFaEIsbUJBQUssWUFBWSxTQUFTLElBQUk7QUFBQSxZQUVsQztBQUFBLFVBRUo7QUFBQSxRQUNBO0FBRUEsWUFBSTtBQUFBLFVBQ0o7QUFBQSxRQUNBO0FBQUEsTUFHQTtBQUFBLElBRUEsQ0FBQztBQUlPLFlBQVE7QUFBQSxNQUNiO0FBQUEsSUFDRDtBQUFBLEVBS0Q7QUFBQSxFQUlBLFdBQVU7QUFFVCxZQUFRO0FBQUEsTUFDUDtBQUFBLElBQ0Q7QUFBQSxFQUVEO0FBR0Q7IiwKICAibmFtZXMiOiBbImltcG9ydF9vYnNpZGlhbiIsICJpbXBvcnRfb2JzaWRpYW4iLCAiaW1wb3J0X29ic2lkaWFuIiwgImltcG9ydF9vYnNpZGlhbiIsICJpbXBvcnRfb2JzaWRpYW4iLCAiaW1wb3J0X29ic2lkaWFuIiwgInRpdGxlIl0KfQo=
