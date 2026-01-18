document.addEventListener('DOMContentLoaded', () => {
    const pickBtn = document.getElementById('pick-btn');
    const resultSection = document.getElementById('result-section');
    const colorBox = document.getElementById('color-box');
    const colorCode = document.getElementById('color-code');
    const statusMsg = document.getElementById('copy-status');
    const historyList = document.getElementById('color-history');
    const clearHistoryBtn = document.getElementById('clear-history');

    // Load history on start
    loadHistory();

    pickBtn.addEventListener('click', async () => {
        // We need to use the EyeDropper API
        if (!window.EyeDropper) {
            statusMsg.textContent = 'Your browser does not support the EyeDropper API';
            return;
        }

        try {
            // Close the popup slightly if possible? No, Chrome ext popups close if lost focus.
            // EyeDropper API works even if popup is open.
            const eyeDropper = new EyeDropper();
            const result = await eyeDropper.open();
            const color = result.sRGBHex;

            handleColorSelection(color);
        } catch (e) {
            console.error(e);
            // User canceled or other error
        }
    });

    clearHistoryBtn.addEventListener('click', () => {
        chrome.storage.local.set({ colors: [] }, () => {
            loadHistory();
        });
    });

    function handleColorSelection(hex) {
        // Update UI
        showColor(hex);
        
        // Save to History
        saveColor(hex);

        // Copy to Clipboard
        copyToClipboard(hex);
    }

    function showColor(hex) {
        resultSection.classList.remove('hidden');
        colorBox.style.backgroundColor = hex;
        colorCode.textContent = hex;
    }

    function copyToClipboard(hex) {
        const now = new Date();
        const timeString = now.toLocaleTimeString(); // e.g., "10:30:00 AM"
        const textToCopy = `${hex} at ${timeString}`;

        navigator.clipboard.writeText(textToCopy).then(() => {
            statusMsg.textContent = 'Copied to clipboard!';
            setTimeout(() => {
                statusMsg.textContent = '';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            statusMsg.textContent = 'Failed to copy';
        });
    }

    function saveColor(hex) {
        const now = new Date();
        const timestamp = now.toISOString();

        chrome.storage.local.get({ colors: [] }, (result) => {
            let colors = result.colors;
            
            // Add new color to the beginning
            colors.unshift({
                hex: hex,
                timestamp: timestamp
            });

            // Keep only last 5
            if (colors.length > 5) {
                colors = colors.slice(0, 5);
            }

            chrome.storage.local.set({ colors: colors }, () => {
                loadHistory();
            });
        });
    }

    function loadHistory() {
        chrome.storage.local.get({ colors: [] }, (result) => {
            const colors = result.colors;
            renderHistory(colors);
        });
    }

    function renderHistory(colors) {
        historyList.innerHTML = '';

        if (colors.length === 0) {
            historyList.innerHTML = '<li class="empty-msg">No colors picked yet.</li>';
            return;
        }

        colors.forEach(item => {
            const date = new Date(item.timestamp);
            const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            const li = document.createElement('li');
            li.className = 'history-item';
            li.innerHTML = `
                <div class="history-color-preview" style="background-color: ${item.hex}"></div>
                <div class="history-details">
                    <span class="history-hex">${item.hex}</span>
                    <span class="history-time">${timeString}</span>
                </div>
            `;
            
            // Allow clicking history to copy again
            li.addEventListener('click', () => {
                handleColorSelection(item.hex);
            });

            historyList.appendChild(li);
        });
    }
});
