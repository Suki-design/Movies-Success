/**
 * Bubble chart class for genre performance analysis
 */
export default class BubbleChart {
    // Attributes
    width; height;
    svg; chart; bubbles; // selections 
    data; margin; // internal data 

    // scales
    scaleX; scaleY; scaleZ; scaleColor;
    // axis
    axisX; axisY;
    // labels
    labelX; labelY;

    //callback attributes
    bubbleClick = () => {};
    bubbleHover = () => {};
    bubbleOut = () => {};

    // constructor
    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;

        this.svg = d3.select(container).append('svg')
            .classed('bubblechart', true)
            .attr('width', this.width)
            .attr('height', this.height);
            
        this.chart = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.margin.top})`);
            
        this.bubbles = this.chart.selectAll('circle.bubble');
        
        //axes selections
        this.axisX = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.height - this.margin.bottom})`);
            
        this.axisY = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left}, ${this.margin.top})`);

        // Add axis labels
        this.labelX = this.svg.append('text')
            .attr('transform', `translate(${this.width / 2}, ${this.height - 5})`)
            .style('text-anchor', 'middle');
            
        this.labelY = this.svg.append('text')
            .attr('transform', `translate(15, ${(this.height - this.margin.top - this.margin.bottom) / 2 + this.margin.top})rotate(-90)`)
            .style('text-anchor', 'middle');

        // title label at the top center
        this.bubbleTitle = this.svg.append("text")
            .attr("x", this.width / 2)
            .attr("y", this.margin.top / 2)
            .style("text-anchor", "middle")
            .style("font-size", "16px")
            .classed('label-title', true)
            .text("Revenue vs Vote Average per Genre");

        this.svg.append('text')
            .attr('x', this.width - this.margin.right - 10)
            .attr('y', this.margin.top)
            .attr('text-anchor', 'end')
            .attr('font-size', '17px')
            .text('*data from 1924-2017');
    }

    // More processing of data structure for the chart
    processData(movies) {
        // Use the same set of valid genres as in BumpChart
        const validGenres = new Set([
            'drama', 'thriller', 'comedy', 'fantasy',
            'romance', 'crime', 'adventure',
            'action', 'horror', 'animation'
        ]);

        // Only include valid genres
        const expandedData = movies.flatMap(movie => 
            movie.genres
                .filter(genre => validGenres.has(genre.toLowerCase()))
                .map(genre => ({
                    genre,
                    revenue: movie.revenue,
                    voteAverage: movie.vote_average
                }))
        );

        // aggregate by genre
        const genreData = d3.flatRollup(
            expandedData,
            v => ({
                movieCount: v.length,
                totalRevenue: d3.sum(v, d => d.revenue),
                avgVote: d3.mean(v, d => d.voteAverage)
            }),
            d => d.genre
        );

        // convert to array for D3 binding
        return Array.from(genreData, ([genre, stats]) => ({ 
            genre, 
            movieCount: stats.movieCount,
            totalRevenue: stats.totalRevenue,
            avgVote: stats.avgVote
        }));
    }

    // Private methods
    #updateBubbles() {
        this.bubbles = this.bubbles
            .data(this.data, d => d.genre)
            .join('circle')
            .classed('bubble', true)
            .attr('cx', d => this.scaleX(d.avgVote))
            .attr('cy', d => this.scaleY(d.totalRevenue))
            .attr('r', d => this.scaleZ(d.movieCount))
            .attr('fill', d => this.scaleColor(d.genre));
            
        // title element as tooltips
        this.bubbles.append('title')
            .text(d => `${d.genre}
                Movies: ${d.movieCount}
                Avg Rating: ${d.avgVote.toFixed(1)}
                Total Revenue: ${d3.format("$,.0f")(d.totalRevenue)}`);

        // Update event bindings
        this.#updateEvents();
    }

    #updateScales() {
        let chartWidth = this.width - this.margin.left - this.margin.right,
            chartHeight = this.height - this.margin.top - this.margin.bottom;
    
        let rangeX = [0, chartWidth],
            rangeY = [chartHeight, 0],
            rangeZ = [5, 40];
    
        let minVote = d3.min(this.data, d => d.avgVote) * 0.95; 
        let maxVote = d3.max(this.data, d => d.avgVote) * 1.05;
    
        let minRevenue = d3.min(this.data, d => d.totalRevenue)*0.30;
        let maxRevenue = d3.max(this.data, d => d.totalRevenue)*1.15;
        
        let domainX = [minVote, maxVote],
            domainY = [minRevenue, maxRevenue],
            domainZ = [0, d3.max(this.data, d => d.movieCount)];
                
        this.scaleX = d3.scaleLinear(domainX, rangeX);
        this.scaleY = d3.scaleLinear(domainY, rangeY);
        this.scaleZ = d3.scaleSqrt(domainZ, rangeZ);
        
        // Use the same custom colors as in BumpChart
        const customColors = [
            "#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2",
            "#7f7f7f", "#ffd60a", "#17becf"
        ];
        
        this.scaleColor = d3.scaleOrdinal()
            .domain([
                'drama', 'thriller', 'comedy', 'fantasy',
                'romance', 'crime', 'adventure',
                'action', 'horror', 'animation'
            ])
            .range(customColors);
    }
    

    #updateAxes() {
        let axisGenX = d3.axisBottom(this.scaleX).ticks(7).tickFormat(d => d.toFixed(1)),
            axisGenY = d3.axisLeft(this.scaleY).ticks(5).tickFormat(d => d3.format("$.2s")(d));

        this.axisX.call(axisGenX);
        this.axisY.call(axisGenY);
    }

    #updateEvents() {
        this.bubbles
            .on('mouseover', (e, d) => {
                d3.select(e.currentTarget).classed('highlighted', true);
                this.bubbleHover(e, d);
            })
            .on('mouseout', (e, d) => {
                d3.select(e.currentTarget).classed('highlighted', false);
                this.bubbleOut(e, d);
            })
            .on('click', (e, d) => {
                const clickedBubble = d3.select(e.currentTarget);
                if (clickedBubble.classed('selected')) {
                    this.highlightBubbles([]);
                }
                this.bubbleClick(e, d);
            });
    }

    // Public API
    render(movies) {
        this.data = this.processData(movies);
        this.#updateScales();
        this.#updateAxes();
        this.#updateBubbles();
        return this;
    }

    setLabels(labelX = 'Vote Average', labelY = 'Total Revenue') {
        this.labelX.text(labelX);
        this.labelY.text(labelY);
        return this;
    }

    setBubbleClick(f = () => {}) {
        this.bubbleClick = f;
        this.#updateEvents();
        return this;
    }

    setBubbleHover(f = () => {}) {
        this.bubbleHover = f;
        this.#updateEvents();
        return this;
    }

    setBubbleOut(f = () => {}) {
        this.bubbleOut = f;
        this.#updateEvents();
        return this;
    }

    highlightBubbles(genres = []) {
        if (genres.length > 0) {
            // apply transition with delay when highlighting from bump chart
            this.bubbles
                .transition()
                .duration(300)
                .delay(200)
                .style('opacity', d => genres.includes(d.genre.toLowerCase()) ? 1 : 0.3);
                
            this.bubbles
                .classed('selected', d => genres.includes(d.genre.toLowerCase()))
                .classed('dimmed', d => !genres.includes(d.genre.toLowerCase()));
        } else {
            // Reset immediately without transition
            this.bubbles
                .style('opacity', 1)
                .classed('selected', false)
                .classed('dimmed', false);
        }
        return this;
    }
}