# Open Lens

> A personal knowledge analytics framework for Obsidian.

Open Lens is an Obsidian plugin designed to help users understand, analyze, and improve their knowledge management workflow.

Unlike traditional note-taking tools that only store information, Open Lens focuses on the relationship between **users and their knowledge base**.

By collecting and analyzing interaction data, Open Lens aims to provide insights into:

* How users interact with their notes
* Which knowledge areas receive the most attention
* Which information may need review
* How personal learning systems evolve over time

---

# Vision

Modern knowledge management is not only about collecting information, but also about understanding:

* What knowledge matters most?
* What should I review next?
* Which areas am I neglecting?
* How is my learning progress changing?

Open Lens aims to become an analytics layer on top of Obsidian, transforming a static vault into an intelligent personal knowledge system.

---

# Activity Heatmap

**Status: Available**

Activity Heatmap is the first visualization module of Open Lens.

It analyzes note interaction behavior and displays the most active areas of a user's vault.

It helps users discover:

* Frequently accessed notes
* Active learning materials
* Important working documents
* Recently used knowledge areas

---

## How It Works

Activity Heatmap is powered by Open Lens activity tracking.

Data flow:

```
User Interaction

      ↓

Activity Tracker

      ↓

Analytics Engine

      ↓

Activity Data

      ↓

Activity Heatmap
```

Current activity signals include:

* Note opening frequency
* Active usage duration
* Recent interaction history

---

## Activity Heatmap Configuration

Activity Heatmap uses Markdown-based configuration.

Example:

````markdown
```open-lens
type:activity
scope:vault
limit:10
background:#202020
cardColor:#2a2a2a
barColor:#dc81cf
````

````

Configuration is stored together with the component, allowing:

- Persistent settings
- Portable components
- Different configurations for different notes

---

# Available Settings

## Scope

Choose which part of the vault should be analyzed.

### Entire Vault

```yaml
scope:vault
````

Analyze all Markdown files.

---

### Custom Folder / File

```yaml
scope:Projects/AI
```

Analyze a specific folder or file path.

Examples:

```yaml
scope:Courses
```

```yaml
scope:Research/Papers
```

---

## Limit

Control the number of displayed results.

Example:

```yaml
limit:10
```

---

## Appearance

Customize the component style.

Available options:

| Setting    | Description                |
| ---------- | -------------------------- |
| background | Component background color |
| cardColor  | Note card color            |
| barColor   | Activity indicator color   |

Example:

```yaml
background:#202020
cardColor:#2a2a2a
barColor:#dc81cf
```

---
# 🧠 Forgetting Reminder

## Overview

**Forgetting Reminder** is a knowledge retention analysis component in OpenLens.

Unlike **Knowledge Activity Heatmap**, which focuses on measuring knowledge usage frequency and interaction intensity, Forgetting Reminder estimates **knowledge forgetting risk** based on learning history and memory decay patterns.

It uses existing OpenLens activity data and applies a forgetting curve-based algorithm to identify notes that may require future review.

---

## How It Works

Forgetting Reminder shares the same data foundation as OpenLens Analytics.

It does not create a separate tracking system.

```
Note Activity Data

        ↓

StorageManager

        ↓

AnalyticsStore

        ↓

Forgetting Calculator

        ↓

Forgetting Risk Ranking
```

The component analyzes existing knowledge activity data, including:

- File access frequency
- Reading duration
- Last opened time
- Review history
- Learning strength

and calculates a forgetting risk score for each note.

---

## Difference Between Heatmap and Forgetting Reminder

| Component | Purpose | Calculation |
| --- | --- | --- |
| 🔥 Knowledge Activity Heatmap | Measure knowledge activity and familiarity | Activity frequency + interaction intensity |
| 🧠 Forgetting Reminder | Estimate possible forgetting risk | Memory decay model + learning strength |

In simple terms:

**Knowledge Activity Heatmap**

> Which knowledge do I interact with the most?

**Forgetting Reminder**

> Which knowledge am I most likely to forget?

---

## Forgetting Risk Calculation

The current algorithm is based on an Ebbinghaus-style forgetting curve.

The system considers two main factors:

### Learning Strength

Learning strength increases through:

- More file interactions
- Longer reading duration
- Review frequency

Higher learning strength means slower forgetting.

---

### Time Decay

As time passes after the last learning activity, memory retention gradually decreases.

The current model estimates retention using:

```
Retention = Learning Strength × e^(-Time / Decay Factor)
```

The forgetting risk is calculated as:

```
Forgetting Risk = 100 - Current Retention
```

A higher score means the note has a higher probability of being forgotten.

---

## Component Preview

Forgetting Reminder displays notes ranked by forgetting risk:

```
🧠 Forgetting Reminder


AI Notes              82  🔴

Machine Learning      65  🟡

Python Basics         31  🟢
```

Each item contains:

- Note name
- Forgetting risk score
- Risk indicator

---

## Interaction

### Open Note

Click the note name to open the corresponding Markdown file.

```
File Name
```

---

### View Details

Click the forgetting risk value to view detailed information.

Example:

```
Forgetting Risk:
82

Last Review:
2026-08-01

Open Count:
15

Reading Time:
120 minutes
```

Displayed information includes:

- Forgetting risk score
- Last review time
- File open count
- Reading duration

---

## Layout Modes

Forgetting Reminder supports multiple display modes.

### Compact Mode

Designed for knowledge dashboards containing many notes.

Features:

- Minimal space usage
- Dense information display
- Suitable for overview pages

Example:

```
AI        82 🔴
Math      60 🟡
Code      30 🟢
```

---

### Fill Mode

Designed for visual dashboards.

Features:

- Adaptive width
- Automatic line wrapping
- Better visual separation

The layout automatically adjusts according to available component space.

---

## Configuration Options

Forgetting Reminder can be customized through the component settings.

### Scope

Choose the analysis range:

- Entire Vault
- Custom folder or file path

---

### Limit

Controls the maximum number of displayed notes.

Example:

```
limit:10
```

will display the top 10 highest-risk notes.

---

### Layout

Choose the display style:

- Compact
- Fill

---

### Appearance

Customize:

- Component background
- Item background
- Low risk color
- Medium risk color
- High risk color

---

### Usage

Insert a Forgetting Reminder component into any Markdown note:

````markdown
```open-lens
type:forgetting
scope:vault
limit:10
displayMode:fill
```

---


# Future Modules

Open Lens is designed to grow into a complete personal knowledge analytics system.

The following modules are planned.

---
## Knowledge Insights

**Status: Planned**

Analyze relationships and patterns inside a knowledge base.

Potential features:

* Knowledge activity trends
* Important concepts discovery
* Learning behavior analysis
* Knowledge gap detection

---

## AI Knowledge Assistant

**Status: Planned**

An AI-powered layer built on top of personal knowledge data.

Potential features:

* Knowledge summarization
* Learning suggestions
* Context-aware assistance
* Personal knowledge queries


---

# Contributing

Open Lens is currently under active development.

Ideas, feedback, and contributions are welcome.

The goal is to build a flexible knowledge analytics framework that helps Obsidian users understand and improve their personal knowledge systems.

---
