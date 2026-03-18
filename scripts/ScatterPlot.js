/**
 * Scatter plot to show revenue vs budget for a given genre in various available regions
 */

// Constant global variable for the duration of the chart transitions
const anim = 1000;

export default class ScatterPlot {

    // Chart Attributes
    width; height;
    svg; chart; points; // selections
    data; margin;
    tooltip; // tooltip

    // Chart scales
    scaleX; scaleY; scaleColor;
    // axes
    axisX; axisY;
    // labels
    labelTitle; labelX; labelY;

    // genre to visualise (default "Action")
    currentGenre = "action";

    // Array of years for filtering
    displayedYears = [];

    // production country filter: "us", "all", or "rest"
    productionCountryFilter = "all";

    // Stored movies dataset
    movies = [];

    // constructor
    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;

        // Create the SVG container
        this.svg = d3.select(container).append("svg")
            .classed("scatterplot", true)
            .attr("width", this.width)
            .attr("height", this.height);

        // Create the main chart group
        this.chart = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left}, ${this.margin.top})`);

        // X axis
        this.axisX = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left}, ${this.height - this.margin.bottom})`);

        // Y axis 
        this.axisY = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left}, ${this.margin.top})`);

        // axes labels
        this.labelX = this.svg.append('text')
            .attr('transform', `translate(${this.width / 2}, ${this.height - 5})`)
            .style('text-anchor', 'middle');

        this.labelY = this.svg.append('text')
            .attr('transform', `translate(15, ${(this.height - this.margin.top - this.margin.bottom) / 2 + this.margin.top})rotate(-90)`)
            .style('text-anchor', 'middle');

        // Title label at the top center (shows current genre)
        this.labelTitle = this.svg.append("text")
            .classed('label-title', true)
            .attr("x", this.width / 2)
            .attr("y", this.margin.top / 2)
            .style("text-anchor", "middle")
            .style("font-size", "16px")
            .text(`Revenue vs Budget for: ${this.currentGenre}`);

        // Create a tooltip div and hide it initially
        this.tooltip = d3.select("body")
            .append("div")
            .attr("class", "tooltip")
            .style("opacity", 0);

        // Production country filter event listener
        const radioButtons = document.querySelectorAll('#scatter-radio input[name="productionCountry"]');
        radioButtons.forEach(rb => {
            rb.addEventListener('change', (event) => {
                this.productionCountryFilter = event.target.value;
                this.render(this.movies);  // Re-render with new filter
            });
        });

        // Listen to changes on the year span select element
        const yearSpanSelect = document.getElementById("yearSpanSelect");
        if (yearSpanSelect) {
            yearSpanSelect.addEventListener("change", (event) => {
                const value = event.target.value;
                let startYear, endYear;
                // Update the span based on the selected option
                if (value === "1") {
                    startYear = 2008;
                    endYear = 2017;
                } else if (value === "2") {
                    startYear = 1998;
                    endYear = 2007;
                } else if (value === "3") {
                    startYear = 1988;
                    endYear = 1997;
                }
                this.setYearSpan(startYear, endYear);
                this.render(this.movies); // Re-render the chart with updated year span
            });
        }
    }

    // Public method to set the displayed year span
    setYearSpan(startYear, endYear) {
        // Create an array of years from startYear to endYear
        this.displayedYears = [];
        for (let year = startYear; year <= endYear; year++) {
            this.displayedYears.push(year);
        }
        return this;
    }

    // Process data: filter movies by the current genre and the displayed years span
    processData(movies) {
        this.data = movies.filter(m => {

            // Check genre and year conditions
            const matchesGenre = m.genres.map(g => g.toLowerCase()).includes(this.currentGenre.toLowerCase());
            const matchesYear = this.displayedYears.includes(m.release_year);

            // Filter by production country
            let matchesCountry = true;
            if (this.productionCountryFilter === 'us') {
                matchesCountry = m.production_countries &&
                    m.production_countries.some(c =>
                        c.toLowerCase() === 'united states of america'
                    );
            } else if (this.productionCountryFilter === 'rest') {
                matchesCountry = m.production_countries &&
                    !m.production_countries.some(c =>
                        c.toLowerCase() === 'united states of america'
                    );
            }
            return matchesGenre && matchesYear && matchesCountry;
        });
    }

    // Private method to update the scales
    #updateScales() {
        const chartWidth = this.width - this.margin.left - this.margin.right;
        const chartHeight = this.height - this.margin.top - this.margin.bottom;

        // Padding percentage (e.g., 0.3% of the data range)
        const paddingPercentage = 0.003;

        // x scale: budget 
        const xExtent = d3.extent(this.data, d => d.budget);
        const xRange = xExtent[1] - xExtent[0];
        const xPadding = xRange * paddingPercentage;

        this.scaleX = d3.scaleLinear()
            .domain([xExtent[0] - xPadding, xExtent[1] + xPadding])
            .range([0, chartWidth])
            .nice();

        // y scale: revenue
        const yExtent = d3.extent(this.data, d => d.revenue);
        const yRange = yExtent[1] - yExtent[0];
        const yPadding = yRange * paddingPercentage;

        this.scaleY = d3.scaleLinear()
            .domain([yExtent[0] - yPadding, yExtent[1] + yPadding])
            .range([chartHeight, 0])
            .nice();

        // Define colors for genres.
        this.scaleColor = () => {
            const genreColors = {
                action: '#e377c2',
                comedy: '#ff7f0e',
                drama: '#9467bd',
                thriller: '#ffd60a',
                adventure: '#2ca02c',
                fantasy: '#d62728',
                romance: '#8c564b',
                animation: '#1f77b4',
                crime: '#7f7f7f',
                horror: '#17becf'
            };
            return genreColors[this.currentGenre.toLowerCase()] || '#7f7f7f';
        };
    }

    // Private method to update the axes
    #updateAxes() {

        const axisGenX = d3.axisBottom(this.scaleX)
            .ticks(6)
            .tickFormat(d3.format('$,'));
        const axisGenY = d3.axisLeft(this.scaleY)
            .ticks(6)
            .tickFormat(d3.format('$.2s'));

        this.axisX.transition().duration(anim).call(axisGenX);
        this.axisY.transition().duration(anim).call(axisGenY);
    }

    // Private method to update the points (circles)
    #updatePoints() {

        const points = this.chart.selectAll('.point')
            .data(this.data, d => d.id || d.title);

        // Bind data to the circles
        points.join(
            enter => enter.append('circle')
                .attr('class', 'point')
                .attr("cx", d => this.scaleX(d.budget))
                .attr("cy", d => this.scaleY(d.revenue))
                .attr("r", 0)
                .attr("fill", this.scaleColor)
                .call(enter => enter.transition().duration(anim)
                    .attr("r", 5))
                // listen for mouse events
                .on("mouseover", (event, d) => {
                    d3.select(event.currentTarget)
                        .classed("highlighted", true)
                        .attr('r', 8);
                    // tooltip when a point is hovered
                    this.tooltip
                        .style("opacity", 1)
                        .html(`Title: ${d.title}<br>Genre: ${d.genres}<br>Budget: $${Intl.NumberFormat().format(d.budget)}<br>
                            Revenue: $${Intl.NumberFormat().format(d.revenue)}`)
                        .style("left", (event.pageX + 5) + "px")
                        .style("top", (event.pageY - 28) + "px");
                })
                .on("mouseout", (event, d) => {
                    d3.select(event.currentTarget)
                        .classed("highlighted", false)
                        .attr('r', 5);
                    this.tooltip.style("opacity", 0);
                }),
            update => update.transition().duration(anim)
                .attr("cx", d => this.scaleX(d.budget))
                .attr("cy", d => this.scaleY(d.revenue)),
            exit => exit.transition().duration(anim)
                // .attr('fill', 'white')
                .attr("r", 0)
                .remove()
        );
    }

    // Renders the scatter plot from the movies dataset
    render(movies) {

        // Store the movies dataset for future re-rendering
        this.movies = movies;

        // If no year span is set, default to the last 10 years.
        if (this.displayedYears.length === 0) {
            const currentYear = new Date().getFullYear();
            this.displayedYears = Array.from({ length: 10 }, (_, i) => currentYear - i).reverse();
        }
        this.processData(movies);
        this.labelTitle.text(`Revenue vs Budget for: ${this.currentGenre}`)
        this.#updateScales();
        this.#updateAxes();
        this.#updatePoints();

        return this;
    }

    // Set axes labels
    setLabels(labelX = 'Budget', labelY = 'Revenue') {
        this.labelX.text(labelX);
        this.labelY.text(labelY);
        return this;
    }

    // Public method to set the current genre and update the chart
    setGenre(genre) {
        this.currentGenre = genre;
        return this;
    }
}