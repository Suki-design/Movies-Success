# Movie Success Trends Dashboard

## Application Overview

This interactive dashboard visualizes various aspects of movie success trends through five(5) visualization charts in a coordinated view. The application analyzes movie data from 1924-2017 and presents insights from the charts.

## Project Structure

### Core Files

- [`index.html`](index.html) - Main entry point containing the dashboard layout and structure
- [`styles/main.css`](styles/main.css) - Primary stylesheet that imports and coordinates all visualization-specific styles
- [`scripts/main.js`](scripts/main.js) - Core JavaScript file that initializes and coordinates all visualizations

### Visualization Components

#### 1. Bump Chart ([`scripts/BumpChart.js`](scripts/BumpChart.js))

- Visualizes genre profit rankings over time
- Interacts with: Scatter Plot, Bubble Chart
- Features:
  - Dynamic year span selection
  - Genre highlighting
  - Interactive tooltips

#### 2. Scatter Plot ([`scripts/ScatterPlot.js`](scripts/ScatterPlot.js))

- Shows revenue vs budget relationship for selected genres
- Interacts with: Bump Chart
- Features:
  - Region filtering (US/Rest of World/All)
  - Year span filtering
  - Movie detail tooltips

#### 3. Bubble Chart ([`scripts/BubbleChart.js`](scripts/BubbleChart.js))

- Displays genre performance metrics through bubble size and position
- Interacts with: Bump Chart
- Features:
  - Genre highlighting
  - Revenue and vote average correlation
  - Interactive tooltips

#### 4. Circular Heat Map ([`scripts/CircularHeatMap.js`](scripts/CircularHeatMap.js))

- Shows release timing patterns for top 1,000 rated movies
- Features:
  - Day/Month correlation visualization
  - Rating-based color encoding
  - Interactive tooltips

#### 5. Choropleth Map ([`scripts/ChoroplethMap.js`](scripts/ChoroplethMap.js))

- Visualizes geographical distribution of bottom 1,000 -rated movies
- Features:
  - Country-specific statistics
  - Rating-based color encoding
  - Interactive zoom and panning

### Stylesheets

- [`styles/main.css`](styles/main.css) - Core styles and layout, imports all other stylesheets.
- [`styles/bubble-chart.css`](styles/bubble-chart.css) - Bubble chart specific styles.
- [`styles/bump-chart.css`](styles/bump-chart.css) - Bump chart specific styles.
- [`styles/scatter-plot.css`](styles/scatter-plot.css) - Scatter plot specific styles.
- [`styles/choropleth-map.css`](styles/choropleth-map.css) - Choropleth map specific styles.

### Data

- [`data/movies_cleaned.json`](data/movies_cleaned.json) - Main dataset containing movie information
- [`data/countries-50m.json`](data/countries-50m.json) - TopoJSON data for choropleth map
- [`data/ithi_movies_cleaned.json`](data/ithi_movies_cleaned.json) - Additional movie data for geographical analysis

## Component Interactions

1. Bump Chart → Scatter Plot: Genre selection updates scatter plot view.
2. Bump Chart → Bubble Chart: Genre selection highlights corresponding bubbles.
3. Year Span Selection → Bump Chart & Scatter Plot: Updates both visualizations' time ranges

## Setup and Dependencies

- D3.js v7
- TopoJSON v3
- Google Fonts (Playfair Display, Inter)

## Maintenance Notes

- Each visualization component follows a class-based architecture.
- Components use consistent margin conventions and scaling approaches.
- Event handling is managed through callback attributes.
- Shared styling is maintained in main.css.
- Component-specific styles are separated into individual CSS files.