document.addEventListener('DOMContentLoaded', function () {
    const socialBtn = document.getElementById('btn-social');
    const socialOverlay = document.getElementById('social-overlay');
    const socialClose = document.getElementById('social-close');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // UI Navigation
    socialBtn.addEventListener('click', (e) => {
        e.preventDefault();
        socialOverlay.style.display = 'flex';
        loadLeaderboard();
        loadFriends();
    });

    socialClose.addEventListener('click', () => {
        socialOverlay.style.display = 'none';
    });

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-tab');
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(target).classList.add('active');
        });
    });

    // Search Functionality
    const searchInput = document.getElementById('user-search-input');
    const searchBtn = document.getElementById('btn-search-users');
    const searchResults = document.getElementById('search-results');

    searchBtn.addEventListener('click', async () => {
        const query = searchInput.value;
        if (!query) return;

        const response = await fetch('/api/social/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        const users = await response.json();
        renderSearch(users);
    });

    function renderSearch(users) {
        searchResults.innerHTML = users.length ? '' : '<p>No travelers found.</p>';
        users.forEach(u => {
            const div = document.createElement('div');
            div.className = 'user-item';

            let actionHtml = '';
            if (u.status === 'none') {
                actionHtml = `<button class="btn-primary action-btn" onclick="sendRequest(${u.id})">Add Friend</button>`;
            } else if (u.status === 'request_received') {
                actionHtml = `<button class="btn-primary action-btn" onclick="acceptRequest(${u.id})">Accept</button>`;
            } else {
                actionHtml = `<span class="user-stats">${u.status.replace('_', ' ')}</span>`;
            }

            div.innerHTML = `
                <div class="user-info">
                    <span class="user-name">${u.username}</span>
                </div>
                ${actionHtml}
            `;
            searchResults.appendChild(div);
        });
    }

    // Friend Request Logic (Global scope for onclick)
    window.sendRequest = async (id) => {
        await fetch('/api/social/request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ friend_id: id })
        });
        searchBtn.click(); // Refresh search view
    };

    window.acceptRequest = async (id) => {
        await fetch('/api/social/accept', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ friend_id: id })
        });
        searchBtn.click();
        loadFriends();
    };

    // Load Friends
    async function loadFriends() {
        const response = await fetch('/api/social/friends');
        const friends = await response.json();
        const list = document.getElementById('friends-list');
        list.innerHTML = friends.length ? '' : '<p>No friends yet. Start exploring!</p>';
        friends.forEach(f => {
            const div = document.createElement('div');
            div.className = 'user-item';
            div.innerHTML = `
                <div class="user-info">
                    <span class="user-name">${f.username}</span>
                    <span class="user-stats">${f.count} countries colored</span>
                </div>
            `;
            list.appendChild(div);
        });
    }

    // Load Leaderboard
    async function loadLeaderboard() {
        const response = await fetch('/api/social/leaderboard');
        const board = await response.json();
        const list = document.getElementById('leaderboard-list');
        list.innerHTML = '';
        board.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'user-item';
            div.innerHTML = `
                <div class="user-info">
                    <span class="user-name">#${index + 1} ${item.username}</span>
                    <span class="user-stats">${item.count} countries colored</span>
                </div>
            `;
            list.appendChild(div);
        });
    }
});
