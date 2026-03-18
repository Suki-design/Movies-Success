export default class CircularHeatMap { 
    // Attributes
    width; height;
    svg; chart; cells; // selections
    data; margin; // internal data
    innerRadius; outerRadius;
    // scales
    angleScale; radiusScale; scaleColor;
    // legend
    legend;

    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;

        // Calculate the center point and radius
        let centerX = width / 2;
        let centerY = height / 2;
        let radius = Math.min(
            width - margin.left - margin.right, 
            height - margin.top - margin.bottom
        ) / 1.4;

        this.innerRadius = radius * 0.2; // 20% of the radius
        this.outerRadius = radius * 0.8; // 80% of the radius

        // Create SVG element and group for chart
        this.svg = d3.select(container).append('svg')
            .classed('circularheatmap', true)
            .attr('width', this.width)
            .attr('height', this.height);

        this.chart = this.svg.append('g')
            .attr('transform', `translate(${centerX}, ${centerY})`);

        this.segments = this.chart.selectAll('path.segment');

        // Create a group for the legend
        this.legend = this.svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${width - margin.right - 120}, ${margin.top})`);
    }

    // Process movie data for the visualization
    processData(movies) {
        // Sort movies by vote_average in descending order and take the top 1000
        let topMovies = movies.sort((a, b) => b.vote_average - a.vote_average).slice(0, 1000);

        // Extract month and day from the data
        let processedData = topMovies.map(movie => ({
         title: movie.title,
        month: typeof movie.release_month === 'number' ? 
            movie.release_month : 
            this.monthsToNumber(movie.release_month),
          day: typeof movie.release_day === 'number' ? 
           movie.release_day : 
            this.daysToNumber(movie.release_day),
         value: movie.vote_average
        })).filter(m => m.month !== null && m.day !== undefined); // Filter out any that couldn't be processed

        // Group and calculate averages per month/day
        let monthDayGroups = new Map();

        for (let movie of processedData) {
            let key = `${movie.month}-${movie.day}`;

            if (!monthDayGroups.has(key)) {
                monthDayGroups.set(key, []);
            }

            monthDayGroups.get(key).push(movie);
        }

        // Calculating average for each group
        const aggregatedData = Array.from(monthDayGroups, ([key, movies]) => {
            let avgRating = d3.mean(movies, m => m.value);
            let topMovie = movies.reduce((max, movie) => movie.value > max.value ? movie : max, movies[0]);
            let [month, day] = key.split('-').map(Number);

            return {
                month,
                day,
                value: avgRating,
                movieCount: movies.length,
                topMovie: topMovie.title,
                topRating: topMovie.value
            };
        });

        return aggregatedData;
    }

    // Convert month name to numerical value
    monthsToNumber(monthName) {
        const monthMap = {
            'january': 0,
            'february': 1,
            'march': 2,
            'april': 3,
            'may': 4,
            'june': 5,
            'july': 6,
            'august': 7,
            'september': 8,
            'october': 9,
            'november': 10,
            'december': 11
        };
        return monthMap[monthName.toLowerCase()];
    }

    // Convert day name to numerical value
    daysToNumber(dayName) {
        const dayMap = new Map([
            ["sunday", 0],
            ["monday", 1],
            ["tuesday", 2],
            ["wednesday", 3],
            ["thursday", 4],
            ["friday", 5],
            ["saturday", 6]
        ]);

        if (typeof dayName === 'string') {
            const lowerCaseDay = dayName.toLowerCase();
            if (dayMap.has(lowerCaseDay)) {
                return dayMap.get(lowerCaseDay);
            }

            // Try parsing as a number
            const parsed = Number(dayName);
            return (parsed >= 0 && parsed <= 6) ? parsed : null;
        }

        return null;
    }
 
    updateScales(data) {
        // Extract valid numerical values from data
        let values = data.map(d => d.value).filter(v => !isNaN(v));
        let [minValue, maxValue] = values.length ? [d3.min(values), d3.max(values)] : [0, 10];
    
        // Define scales for angle, radius, and color
        this.angleScale = d3.scaleLinear().domain([0, 12]).range([0, 2 * Math.PI]);
        this.radiusScale = d3.scaleBand().domain([...Array(7).keys()]).range([this.innerRadius, this.outerRadius]);
        this.scaleColor = d3.scaleSequential(d3.interpolatePlasma).domain([maxValue, minValue]);
    
        return { minValue, maxValue };
    }
    
    updateSegments(data) {
        // Update scales and extract min/max values
        let { minValue, maxValue } = this.updateScales(data);
    
        // Define arc generator for radial segments
        let arc = d3.arc()
            .innerRadius(d => this.radiusScale(d.day))
            .outerRadius(d => this.radiusScale(d.day) + this.radiusScale.bandwidth())
            .startAngle(d => this.angleScale(d.month))
            .endAngle(d => this.angleScale(d.month + 1));
    
        let months = ["January", "February", "March", "April", "May", "June", 
                        "July", "August", "September", "October", "November", "December"];
        let days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    
        // Add a border circle around the heatmap
        this.chart.append('circle')
            .attr('r', this.outerRadius + 1) // Slightly larger than outer radius
            .attr('fill', 'none')
            .attr('stroke', 'black') // Border color
            .attr('stroke-width', 2);
            
        // Draw arc segments.
        this.chart.selectAll('.segment')
            .data(data)
            .join('path')
            .attr('class', 'segment')
            .attr('d', arc)
            .attr('fill', d => this.scaleColor(d.value))
            .attr('stroke', 'white')
            .attr('stroke-width', 0.5)
            .append('title') // Add tooltip information
            .text(d => `Month: ${months[d.month] || d.month}
                        Day: ${days[d.day] || d.day}
                        Avg Rating: ${d.value?.toFixed(1) || 'N/A'}
                        Movies: ${d.movieCount}
                        Top Movie: ${d.topMovie} (${d.topRating?.toFixed(1)})`);
    
        // Draw legend and labels
        this.drawLegend(minValue, maxValue, this.scaleColor);
        this.monthLabels();
        this.dayLabels();
    }
    
    monthLabels() {
        // Define month labels for visualization
        let monthLabels = [
            { month: 0, label: "Jan" }, { month: 1, label: "Feb" }, { month: 2, label: "Mar" },
            { month: 3, label: "Apr" }, { month: 4, label: "May" }, { month: 5, label: "Jun" },
            { month: 6, label: "Jul" }, { month: 7, label: "Aug" }, { month: 8, label: "Sep" },
            { month: 9, label: "Oct" }, { month: 10, label: "Nov" }, { month: 11, label: "Dec" }
        ];
    
        let angleScale = d3.scaleLinear().domain([0, 12]).range([0, 2 * Math.PI]);
    
        // Draw month labels on chart
        this.chart.selectAll('.month-label')
            .data(monthLabels)
            .join('text')
            .attr('class', 'month-label')
            .attr('x', d => (this.outerRadius + 20) * Math.sin(angleScale(d.month + 0.5)))
            .attr('y', d => -(this.outerRadius + 20) * Math.cos(angleScale(d.month + 0.5)))
            .attr('text-anchor', 'middle')
            .attr('alignment-baseline', 'middle')
            .text(d => d.label);
    }
    
    dayLabels() {
        // Define day labels for visualization
        let dayLabels = [
            { day: 0, label: "Sun" }, { day: 1, label: "Mon" }, { day: 2, label: "Tue" },
            { day: 3, label: "Wed" }, { day: 4, label: "Thu" }, { day: 5, label: "Fri" },
            { day: 6, label: "Sat" }
        ];
    
        let radiusScale = d3.scaleBand().domain([0, 1, 2, 3, 4, 5, 6]).range([this.innerRadius, this.outerRadius]);
    
        // Draw day labels on chart
        this.chart.selectAll('.day-label').remove()
            .data(dayLabels)
            .join('text')
            .attr('class', 'day-label')
            .attr('x', -10)
            .attr('y', d => -(radiusScale(d.day) + radiusScale.bandwidth() / 2))
            .attr('text-anchor', 'end')
            .attr('alignment-baseline', 'middle')
            .text(d => d.label);
    }
    
    drawLegend(minValue, maxValue, colorScale) {
        // Create legend group
        let legend = this.svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${this.width - this.margin.right - 60}, ${this.margin.top})`);
        
        // Add title for legend
        legend.append('text')
            .attr('class', 'legend-title')
            .attr('x', 0)
            .attr('y', 0)
            .text('Vote Average');
        
        // Create color gradient legend
        let gradientHeight = 150;
        let gradientWidth = 20;
        let gradientSteps = 20;
        
        for (let i = 0; i < gradientSteps; i++) {
            let value = maxValue - (i / gradientSteps) * (maxValue - minValue);
            legend.append('rect')
                .attr('x', 0)
                .attr('y', 20 + i * (gradientHeight / gradientSteps))
                .attr('width', gradientWidth)
                .attr('height', gradientHeight / gradientSteps + 1)
                .attr('fill', colorScale(value));
        }   
        // Add labels for max and min values
        legend.append('text')
            .attr('class', 'legend-label')
            .attr('x', gradientWidth + 5)
            .attr('y', 20)
            .text(maxValue.toFixed(1));
            
        legend.append('text')
            .attr('class', 'legend-label')
            .attr('x', gradientWidth + 5)
            .attr('y', 20 + gradientHeight)
            .text(minValue.toFixed(1));
    }
    
    // Main render method to process and visualize data
    render(movies) {
        let processedData = this.processData(movies);
        this.updateSegments(processedData);
        return this;
    }
}