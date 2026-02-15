document.addEventListener('DOMContentLoaded', function () {
    const map = L.map('map', {
        center: [20, 0],
        zoom: 2,
        minZoom: 2,
        maxBounds: [[-90, -180], [90, 180]]
    });

    let selectedColor = '#ffb7b2';
    let geojsonLayer;
    let userVisits = {};

    // Helper to fetch flag from Wikipedia REST API
    async function getWikipediaFlag(countryName) {
        const title = encodeURIComponent(countryName.replace(/ /g, '_'));
        try {
            const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
            if (!response.ok) return null;
            const data = await response.json();
            return data.originalimage ? data.originalimage.source : (data.thumbnail ? data.thumbnail.source : null);
        } catch (e) {
            console.error(`Failed to fetch flag for ${countryName}:`, e);
            return null;
        }
    }

    // Base Style (Cozy B&W)
    function style(feature) {
        const countryId = feature.id || feature.properties.iso_a3;
        const color = userVisits[countryId] || '#ffffff';
        return {
            fillColor: color,
            weight: 3,
            opacity: 1,
            color: '#333', // Thick hand-drawn lines
            fillOpacity: 1
        };
    }

    // Palette Interactivity (Global Theme Switcher)
    const swatches = document.querySelectorAll('.color-swatch');
    swatches.forEach(swatch => {
        swatch.addEventListener('click', async () => {
            swatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            selectedColor = swatch.getAttribute('data-color');

            // Bulk update colored countries
            const response = await fetch('/api/visits/bulk-color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: selectedColor })
            });

            if (response.ok) {
                await fetchVisits();
                geojsonLayer.eachLayer(layer => {
                    const id = layer.feature.id || layer.feature.properties.iso_a3;
                    if (userVisits[id]) {
                        layer.setStyle(style(layer.feature));
                    }
                });
            }
        });
    });

    // Loading Visited Countries
    async function fetchVisits() {
        const response = await fetch('/api/visits');
        const data = await response.json();
        userVisits = {};

        const continents = new Set();
        data.forEach(v => {
            userVisits[v.country_id] = v.color;
            if (v.continent) continents.add(v.continent);
        });

        updateStats(data.length, continents.size);
    }

    function updateStats(count, continentCount) {
        const total = 195; // Rough estimate of countries
        document.getElementById('count-countries').innerText = count;
        document.getElementById('count-percentage').innerText = Math.round((count / total) * 100) + '%';

        if (document.getElementById('count-continents')) {
            document.getElementById('count-continents').innerText = continentCount;
        }
    }

    // Toggle/Set Color Visit
    async function updateVisit(countryId, color, continent) {
        const response = await fetch('/api/visit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ country_id: countryId, color: color, continent: continent })
        });
        if (response.ok) {
            const data = await response.json();
            userVisits[countryId] = data.color;
            await fetchVisits();
            geojsonLayer.eachLayer(layer => {
                const id = layer.feature.id || layer.feature.properties.iso_a3;
                if (id === countryId) {
                    layer.setStyle(style(layer.feature));
                }
            });
            return data.status;
        }
    }

    // Initialize Map Content
    async function init() {
        await fetchVisits();

        const geojsonUrl = 'https://raw.githubusercontent.com/datasets/geo-boundaries-world-110m/master/countries.geojson';

        const response = await fetch(geojsonUrl);
        const data = await response.json();

        const paletteColors = ['#ffb7b2', '#ffdac1', '#fff9aa', '#b5ead7', '#c7ceea', '#e2f0cb'];

        geojsonLayer = L.geoJson(data, {
            style: style,
            onEachFeature: (feature, layer) => {
                const countryName = feature.properties.name || "Unknown Country";
                const countryId = feature.id || feature.properties.iso_a3;
                const continent = feature.properties.continent;
                const wikiUrl = `https://en.wikipedia.org/wiki/${countryName.replace(/ /g, '_')}`;

                // Popup Template (Flag starts as empty or placeholder)
                const popupContent = `
                    <div class="popup-content" id="popup-${countryId}">
                        <div class="popup-header">
                            <div class="flag-container" style="position: relative; width: 24px; height: 16px;">
                                <div class="flag-placeholder" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: #fdfcfb; border: 1px dashed var(--border-color); border-radius: 3px;"></div>
                                <img src="" class="flag-img" id="flag-${countryId}" style="display: none;" alt="${countryName} flag">
                            </div>
                            <div class="popup-title"><strong>${countryName}</strong></div>
                        </div>
                        <div class="popup-palette">
                            ${paletteColors.map(c => `<div class="popup-swatch" style="background-color: ${c}" data-color="${c}"></div>`).join('')}
                        </div>
                        <a href="${wikiUrl}" target="_blank" class="wiki-link">Learn more &rarr;</a>
                    </div>
                `;

                layer.bindPopup(popupContent, {
                    className: 'cozy-popup-wrapper',
                    offset: [0, -10]
                });

                // Attach events when the popup opens
                layer.on('popupopen', async () => {
                    const popupEl = document.getElementById(`popup-${countryId}`);
                    const flagImg = document.getElementById(`flag-${countryId}`);
                    const placeholder = popupEl.querySelector('.flag-placeholder');

                    // Fetch flag from Wikipedia
                    const flagUrl = await getWikipediaFlag(countryName);
                    if (flagUrl && flagImg) {
                        flagImg.src = flagUrl;
                        flagImg.style.display = 'block';
                        if (placeholder) placeholder.style.display = 'none';
                    }

                    const swatches = popupEl.querySelectorAll('.popup-swatch');
                    swatches.forEach(s => {
                        s.addEventListener('click', async () => {
                            const newColor = s.getAttribute('data-color');
                            await updateVisit(countryId, newColor, continent);
                            layer.closePopup();
                        });
                    });
                });

                layer.on('mouseover', function () {
                    this.setStyle({ weight: 5, color: '#000', fillOpacity: 0.8 });
                    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
                        layer.bringToFront();
                    }
                });

                layer.on('mouseout', function () {
                    this.setStyle({ weight: 3, color: '#333', fillOpacity: 1 });
                });
            }
        }).addTo(map);
    }

    init();
});
