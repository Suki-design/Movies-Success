/**
 * Bump chart to visualize profit of all genres over a given time period (10 years)
 */

// Constant global variable for the duration of the chart transitions
const anim = 1000;

export default class BumpChart {

    // Chart Attributes
    width; height;
    svg; chart; lines; // selections 
    data; margin;
    tooltip; // tooltip

    // Chart scales
    scaleX; scaleY; scaleColor;
    // axes
    axisX; axisY; axisRight;
    // labels
    labelTitle; labelX; labelY;

    // Callback attributes
    lineClick = () => { };
    lineHover = () => { };
    lineOut = () => { };

    // constructor 
    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;

        // Create the SVG container
        this.svg = d3.select(container).append('svg')
            .classed('bumpchart', true)
            .attr('width', this.width)
            .attr('height', this.height);

        // Create the main chart group
        this.chart = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.margin.top})`);

        this.lines = this.chart.selectAll('.line');

        // X axis selection
        this.axisX = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.height - this.margin.bottom})`);

        // left axis for the genre rank
        this.axisY = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.margin.top})`);

        // right axis for genres
        this.axisRight = this.svg.append('g')
            .attr('transform', `translate(${this.width - this.margin.right}, ${this.margin.top})`);

        // axes labels
        this.labelX = this.svg.append('text')
            .attr('transform', `translate(${this.width / 2}, ${this.height - 5})`)
            .style('text-anchor', 'middle');

        this.labelY = this.svg.append('text')
            .attr('transform', `translate(15, ${(this.height - this.margin.top - this.margin.bottom) / 2 + this.margin.top})rotate(-90)`)
            .style('text-anchor', 'middle');

        // Create a tooltip div and hide it initially
        this.tooltip = d3.select('body')
            .append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0);
    }

    // Process data from movies
    processData(movies) {

        // Selecting the genres we want to visualise
        const validGenres = new Set([
            'drama', 'thriller', 'comedy', 'fantasy',
            'romance', 'crime', 'adventure',
            'action', 'horror', 'animation'
        ]);

        // Map the data we need and only keep valid genres
        const expandedData = movies.flatMap(movie =>
            movie.genres
                .filter(genre => validGenres.has(genre.toLowerCase()))
                .map(genre => ({
                    genre: genre.toLowerCase(),
                    year: movie.release_year,
                    profit: movie.revenue - movie.budget
                }))
        );

        // Group by year and genre to compute total profit
        const nestedData = d3.groups(expandedData,
            d => d.year,
            d => d.genre);

        // For each year, compute profit for each genre and assign ranking
        const yearGenreProfit = nestedData.map(([year, genreGroup]) => {
            const genreProfits = genreGroup.map(([genre, items]) => {
                return {
                    genre: genre,
                    year: year,
                    profit: d3.sum(items, d => d.profit)
                };
            });

            // Sort genres by profit descending; rank 1 is highest profit
            genreProfits.sort((a, b) => b.profit - a.profit);
            genreProfits.forEach((d, i) => d.rank = i + 1);
            return {
                year: year,
                values: genreProfits
            };
        });

        // Extract unique genres from the expandedData and returning it in an array.
        const genres = Array.from(new Set(expandedData.map(d => d.genre)));

        // Extract unique release years from the movies array and sort ascending.
        const allYears = [...new Set(movies.map(m => m.release_year))].sort((a, b) => a - b);

        // Determine displayed years based on selectedYearSpan. 2017 based on our dataset
        const selectedValue = this.selectedYearSpan || 1;
        const startYear = 2017 - (selectedValue - 1) * 10;
        const endYear = startYear - 9;
        const displayedYears = allYears.filter(y => y >= endYear && y <= startYear);

        // Map data to get the genre and values to draw map
        this.data = genres.map(genre => {
            const values = displayedYears.map(year => {
                // Find the group for the current year.
                const yearData = yearGenreProfit.find(ygp => ygp.year == year);
                if (yearData) {
                    const record = yearData.values.find(d => d.genre === genre);
                    // If there's a record, return it; otherwise, return a default record.
                    return record || { genre, year, profit: 0, rank: null };
                }
                // If no data for that year exists at all, return a default record.
                return { genre, year, profit: 0, rank: null };
            });
            return { genre, values };
        });
    }

    // Private method to update the lines
    #updateLines() {

        // Bind data to the path elements using genre as key
        this.lines = this.lines.data(this.data, d => d.genre)
            .join(
                enter => enter.append('path')
                    .classed('line', true)
                    .attr('d', d => this.lineGenerator(d.values))
                    .attr('fill', 'none')
                    .attr('stroke', d => this.scaleColor(d.genre))
                    .attr('stroke-width', 4),
                update => update.transition().duration(anim)
                    .attr('d', d => this.lineGenerator(d.values))
                    .attr('stroke', d => this.scaleColor(d.genre)),
                exit => exit.transition().duration(anim)
                    .attr('opacity', 0)
                    .remove()
            );
        this.#updateLineEvents();
    }

    // Private method to update the points for each data value
    #updatePoints() {

        // Map data from values object
        const pointsData = this.data.flatMap(series =>
            series.values
                .filter(v => v.rank !== null) // Exclude invalid ranks
                .map(v => Object.assign({ genre: series.genre }, v))
        );
        // Bind data to the circles
        const points = this.chart.selectAll('.point')
            .data(pointsData, d => `${d.genre}_${d.year}`);

        points.join(
            enter => enter.append('circle')
                .classed('point', true)
                .attr('cx', d => this.scaleX(d.year) + 2)
                .attr('cy', d => this.scaleY(d.rank))
                .attr('r', 0)
                .attr('fill', d => this.scaleColor(d.genre))
                .attr('stroke', 'none')
                .attr('stroke-width', 2)
                .call(enter => enter.transition().duration(anim)
                    .attr('r', 4))
                .on('mouseover', (event, d) => {
                    // Highlight the point and its corresponding line
                    d3.select(event.currentTarget)
                        .classed('highlighted', true)
                        .attr('stroke', this.scaleColor(d.genre))
                        .raise();
                    this.chart.selectAll('.line')
                        .filter(p => p.genre === d.genre)
                        .classed('highlighted', true)
                        .raise();
                    // Show tooltip with year and rank for the point
                    this.tooltip
                        .style('opacity', 1)
                        .html(`Year: ${d.year}<br>Rank: ${d.rank}`)
                        .style('left', (event.pageX + 5) + 'px')
                        .style('top', (event.pageY - 28) + 'px');
                })
                .on('mouseout', (event, d) => {
                    d3.select(event.currentTarget)
                        .classed('highlighted', false)
                        .attr('stroke', 'none');
                    this.chart.selectAll('.line')
                        .filter(p => p.genre === d.genre)
                        .classed('highlighted', false);
                    this.tooltip.style('opacity', 0);
                }),
            update => update.transition().duration(anim)
                .attr('cx', d => this.scaleX(d.year))
                .attr('cy', d => this.scaleY(d.rank)),
            exit => exit.transition().duration(anim)
                .attr('r', 0)
                .remove()
        );
    }

    // Private method to update scales
    #updateScales() {

        // Custom colour mapping for the bump chart genres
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

        const chartWidth = this.width - this.margin.left - this.margin.right;
        const chartHeight = this.height - this.margin.top - this.margin.bottom;

        // x scale: unique years sorted in ascending order
        const years = Array.from(new Set(this.data.flatMap(d => d.values.map(v => v.year)))).sort((a, b) => a - b);
        this.scaleX = d3.scalePoint()
            .domain(years)
            .range([0, chartWidth])
            .padding(0.1);

        // y scale
        const maxRank = d3.max(this.data, d => d3.max(d.values, v => v.rank));
        this.scaleY = d3.scaleLinear()
            .domain([maxRank, 1]) // Inverted so rank 1 is at the top
            .range([chartHeight, 0]);

        // Color scale: to keep colors consistent everytime we update the chart
        this.scaleColor = d3.scaleOrdinal()
            .domain(Object.keys(genreColors))
            .range(Object.values(genreColors));
    }

    // Private method to update the axes
    #updateAxes() {

        // Getting the last year and its rank
        const maxRank = this.scaleY.domain()[0];
        const finalYear = d3.max(this.data.flatMap(d => d.values.map(v => v.year)));

        // x-axis to show integer years
        const axisGenX = d3.axisBottom(this.scaleX)
            .tickFormat(d3.format("d")) // Format years as integers
            .ticks(d3.timeYear.every(1)); // Show a tick for every year

        // left y-axis
        const axisGenLeft = d3.axisLeft(this.scaleY)
            .ticks(maxRank)
            .tickFormat(d => d);

        // right y-axis
        const rankToGenre = {};
        this.data.forEach(d => {
            const rec = d.values.find(v => v.year === finalYear);
            if (rec) rankToGenre[rec.rank] = d.genre;
        });
        const axisGenRight = d3.axisRight(this.scaleY)
            .tickValues(d3.range(1, maxRank + 1))
            .tickFormat(d => {
                const genre = rankToGenre[d] || '';
                return genre ? genre.charAt(0).toUpperCase() + genre.slice(1) : '';
              });

        // Apply transitions
        this.axisX.transition().duration(anim).call(axisGenX);
        this.axisY.transition().duration(anim).call(axisGenLeft);
        this.axisRight.transition().duration(anim).call(axisGenRight);
    }

    // Private method to refresh event listeners on the lines (for highlighting)
    #updateLineEvents() {

        // Remove any previous listeners and attach new ones to lines
        this.lines.on('mouseover', (event, d) => {
            d3.select(event.currentTarget)
                .classed('highlighted', true)
                .raise();
            // highlight corresponding points
            this.chart.selectAll('.point')
                .filter(p => p.genre === d.genre)
                .classed('highlighted', true)
                .attr('stroke', this.scaleColor(d.genre))
                .attr('stroke-width', 8)
                .raise();
            // tooltip for line
            this.tooltip
                .style('opacity', 1)
                .html(`Genre: ${d.genre}`)
                .style('left', (event.pageX + 5) + 'px')
                .style('top', (event.pageY - 28) + 'px');
            this.lineHover(event, d);
        })
            .on('mouseout', (event, d) => {
                d3.select(event.currentTarget)
                    .classed('highlighted', false);
                this.chart.selectAll('.point')
                    .filter(p => p.genre === d.genre)
                    .classed('highlighted', false)
                    .attr('stroke', 'none');;
                this.tooltip.style('opacity', 0);
                this.lineOut(event, d);
            })
            .on('click', (e, d) => {
                this.lineClick(e, d);
            });
    }

    // Renders the bump chart from the movies dataset
    render(movies) {

        // Initial processing of data
        this.processData(movies);

        // Create a line generator that maps a data point (year, rank) to x and y coordinates
        this.lineGenerator = d3.line()
            .defined(d => d.rank !== null)
            .x(d => this.scaleX(d.year))
            .y(d => this.scaleY(d.rank));

        // Attach event listener for the year span select element from scatter plot
        const yearSpanSelect = document.getElementById('yearSpanSelect');
        if (yearSpanSelect) {
            yearSpanSelect.addEventListener('change', (e) => {
                this.selectedYearSpan = parseInt(e.target.value);
                // Re-process data and update scales, lines, axes, and points on selection change
                this.processData(movies);
                this.#updateScales();
                this.#updateLines();
                this.#updateAxes();
                this.#updatePoints();
            });
        }

        // Update scales, lines, axes, and points for initial render
        this.#updateScales();
        this.#updateLines();
        this.#updateAxes();
        this.#updatePoints();

        return this;
    }

    // Set axes labels
    setLabels(labelX = 'Years', labelY = 'Genre Ranking') {
        this.labelX.text(labelX);
        this.labelY.text(labelY);
        return this;
    }

    // Public methods to set callbacks for interactivity
    setLineClick(f = () => { }) {
        this.lineClick = f;
        this.#updateLineEvents();
        return this;
    }

    setLineHover(f = () => { }) {
        this.lineHover = f;
        this.#updateLineEvents();
        return this;
    }

    setLineOut(f = () => { }) {
        this.lineOut = f;
        this.#updateLineEvents();
        return this;
    }

    highlightLines(keys = [], tag = 'highlighted') {
        this.lines.classed(tag, false);
        this.lines.filter(d => keys.includes(d.genre))
            .classed(tag, true)
            .raise();
        return this;
    }
}