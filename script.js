// --- Clubs & Discussion Center ---
const clubsList = document.getElementById('clubs-list');
const refreshClubsBtn = document.getElementById('refresh-clubs');
const clubDetails = document.getElementById('club-details');
const clubName = document.getElementById('club-name');
const clubDesc = document.getElementById('club-desc');
const joinLeaveBtn = document.getElementById('join-leave-club');
const clubPosts = document.getElementById('club-posts');
const newPostContent = document.getElementById('new-post-content');
const submitPostBtn = document.getElementById('submit-post');

let selectedClub = null;
let myClubs = [];

async function fetchClubs() {
	const res = await fetch('/api/clubs', authHeader());
	const clubs = await res.json();
	clubsList.innerHTML = clubs.map(club =>
		`<div class="club-card" data-id="${club.id}">
			<strong>${club.name}</strong> <span>${club.is_private ? '🔒' : ''}</span><br>
			<small>${club.description || ''}</small>
			<button class="view-club" data-id="${club.id}">View</button>
		</div>`
	).join('');
}

async function fetchMyClubs() {
	const res = await fetch('/api/myclubs', authHeader());
	myClubs = await res.json();
}

function showClubDetails(club) {
	selectedClub = club;
	clubDetails.style.display = '';
	clubName.textContent = club.name;
	clubDesc.textContent = club.description || '';
	joinLeaveBtn.textContent = myClubs.some(c => c.id === club.id) ? 'Leave Club' : 'Join Club';
	loadClubPosts(club.id);
}

async function loadClubPosts(clubId) {
	const res = await fetch(`/api/clubs/${clubId}/posts`, authHeader());
	const posts = await res.json();
	clubPosts.innerHTML = posts.map(post =>
		`<div class="club-post">
			<b>User #${post.user_id}</b>: ${post.content}
			${post.spoiler ? '<span class="spoiler">(spoiler)</span>' : ''}
		</div>`
	).join('');
}

refreshClubsBtn.onclick = async () => {
	await fetchClubs();
	await fetchMyClubs();
	clubDetails.style.display = 'none';
};

clubsList.onclick = async (e) => {
	if (e.target.classList.contains('view-club')) {
		const clubId = e.target.dataset.id;
		const res = await fetch('/api/clubs', authHeader());
		const clubs = await res.json();
		const club = clubs.find(c => c.id == clubId);
		if (club) showClubDetails(club);
		await fetchMyClubs();
	}
};

joinLeaveBtn.onclick = async () => {
	if (!selectedClub) return;
	const clubId = selectedClub.id;
	const action = myClubs.some(c => c.id === clubId) ? 'leave' : 'join';
	await fetch(`/api/clubs/${clubId}/${action}`, {
		method: 'POST',
		...authHeader(),
	});
	await fetchMyClubs();
	joinLeaveBtn.textContent = myClubs.some(c => c.id === clubId) ? 'Leave Club' : 'Join Club';
};

submitPostBtn.onclick = async () => {
	if (!selectedClub) return;
	const content = newPostContent.value.trim();
	if (!content) return alert('Post cannot be empty');
	await fetch(`/api/clubs/${selectedClub.id}/posts`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			...authHeader().headers,
		},
		body: JSON.stringify({ content }),
	});
	newPostContent.value = '';
	loadClubPosts(selectedClub.id);
};

// Helper for auth header
function authHeader() {
	const token = localStorage.getItem('token');
	return token ? { headers: { Authorization: 'Bearer ' + token } } : {};
}

// Initial load
if (clubsList) {
	fetchClubs();
	fetchMyClubs();
}

// --- Theme Switcher ---
const themeSwitch = document.getElementById('theme-switch');
themeSwitch.onclick = () => {
	const current = document.documentElement.getAttribute('data-theme');
	const next = current === 'dark' ? '' : 'dark';
	document.documentElement.setAttribute('data-theme', next);
	themeSwitch.textContent = next === 'dark' ? '☀️ Theme' : '🌙 Theme';
	localStorage.setItem('theme', next);
};
// Load theme from storage
const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
	document.documentElement.setAttribute('data-theme', savedTheme);
	themeSwitch.textContent = savedTheme === 'dark' ? '☀️ Theme' : '🌙 Theme';
}

// --- Tag & Filter Bar ---
const tagEls = document.querySelectorAll('.tag[data-tag]');
const statusFilter = document.getElementById('status-filter');
let selectedTags = [];

tagEls.forEach(tagEl => {
	tagEl.onclick = () => {
		const tag = tagEl.dataset.tag;
		if (selectedTags.includes(tag)) {
			selectedTags = selectedTags.filter(t => t !== tag);
			tagEl.classList.remove('selected');
		} else {
			selectedTags.push(tag);
			tagEl.classList.add('selected');
		}
		applyFilters();
	};
});

statusFilter.onchange = () => {
	applyFilters();
};

function applyFilters() {
	// Example: filter cards by tags and status
	const cards = document.querySelectorAll('.card, .club-card');
	const status = statusFilter.value;
	cards.forEach(card => {
		let show = true;
		// Tag filter (assume data-tags="tag1,tag2")
		const tags = (card.dataset.tags || '').split(',');
		if (selectedTags.length && !selectedTags.some(t => tags.includes(t))) {
			show = false;
		}
		// Status filter (assume data-status)
		if (status && card.dataset.status !== status) {
			show = false;
		}
		card.style.display = show ? '' : 'none';
	});
}
// TMDB API key can be set by the user via the header input. Default blank.
let TMDB_API_KEY = '';

// Check auth on page load
document.addEventListener('DOMContentLoaded', () => {
	const token = localStorage.getItem('mf_token');
	if (!token) {
		// Redirect to login
		globalThis.location.href = '/frontend/auth.html';
		return;
	}
	
	// Display user info if available
	const userInfo = localStorage.getItem('mf_user');
	if (userInfo) {
		try {
			const user = JSON.parse(userInfo);
			const userDisplay = document.getElementById('userDisplay');
			if (userDisplay) {
				userDisplay.textContent = `Hi, ${user.name || user.email}`;
			}
		} catch (e) {
			console.error('Failed to parse user info:', e);
		}
	}
	
	// Setup logout button
	const logoutBtn = document.getElementById('logoutBtn');
	if (logoutBtn) {
		logoutBtn.addEventListener('click', () => {
			localStorage.removeItem('mf_token');
			localStorage.removeItem('mf_user');
			globalThis.location.href = '/frontend/auth.html';
		});
	}
});

// Save key from input if provided
const tmdbKeyInput = document.getElementById('tmdbKeyInput');
const saveApiKeyBtn = document.getElementById('saveApiKey');
saveApiKeyBtn.addEventListener('click', () => {
	TMDB_API_KEY = tmdbKeyInput.value.trim();
	saveApiKeyBtn.textContent = TMDB_API_KEY ? 'Saved' : 'Save';
	setTimeout(() => { saveApiKeyBtn.textContent = 'Save'; }, 1200);
});

const PLACEHOLDER = 'https://via.placeholder.com/80x110?text=No+Image';

const input = document.getElementById('searchInput');
const suggestionsEl = document.getElementById('suggestions');

let filtered = [];
let focusedIndex = -1;
let debounceTimer = null;

function debounce(fn, wait) {
	return function (...args) {
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => fn.apply(this, args), wait);
	};
}

async function fetchAnime(query) {
	// Jikan (MyAnimeList) public API - no key required
	try {
		const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8`;
		const res = await fetch(url);
		if (!res.ok) return [];
		const data = await res.json();
		return data.data.map(a => ({
			id: `anime-${a.mal_id}`,
			title: a.title,
			type: 'Anime',
			img: a.images?.jpg?.image_url || PLACEHOLDER,
			desc: a.synopsis ? a.synopsis.slice(0, 80) : ''
		}));
	} catch (err) {
		console.error('Failed to fetch anime:', err);
		return [];
	}
}

async function fetchMovies(query) {
	if (!TMDB_API_KEY) return [];
	try {
		const url = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&page=1`;
		const res = await fetch(url);
		if (!res.ok) return [];
		const data = await res.json();
		return (data.results || []).slice(0, 8).map(m => ({
			id: `movie-${m.id}`,
			title: m.title,
			type: 'Movie',
			img: m.poster_path ? `https://image.tmdb.org/t/p/w154${m.poster_path}` : PLACEHOLDER,
			desc: m.release_date ? `${m.release_date}` : ''
		}));
	} catch (err) {
		console.error('Failed to fetch movies:', err);
		console.error('Failed to fetch movies:', err);
		return [];
	}
}

async function searchAndRender(query) {
	if (!query) {
		filtered = [];
		renderSuggestions(filtered);
		return;
	}
	// Run anime fetch (always) and movie fetch (if key) in parallel
	const [animeRes, movieRes] = await Promise.all([fetchAnime(query), fetchMovies(query)]);
	// Merge results, favor anime first then movies, remove duplicates by title
	const combined = [...animeRes, ...movieRes];
	const seen = new Set();
	filtered = combined.filter(item => {
		const key = item.title.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	}).slice(0, 8);
	// If no API results, keep a simple local fallback suggestion by constructing a single item
	if (!filtered.length) {
		filtered = [{ id: 'local-1', title: query, type: 'Result', img: PLACEHOLDER, desc: '' }];
	}
	renderSuggestions(filtered);
}

function renderSuggestions(list) {
	suggestionsEl.innerHTML = '';
	if (!list.length) {
		suggestionsEl.classList.add('hidden');
		return;
	}
	suggestionsEl.classList.remove('hidden');

	for (let idx = 0; idx < list.length; idx++) {
		const item = list[idx];
		const div = document.createElement('div');
		div.className = 'suggestion-item';
		div.setAttribute('role', 'option');
		div.dataset.index = idx;
		div.id = `suggestion-${idx}`;

		// Use mousedown for selection to prevent blur race condition
		div.addEventListener('mousedown', (ev) => {
			ev.preventDefault();
			chooseItem(idx);
		});

		div.addEventListener('mouseenter', () => {
			setFocused(idx);
		});

		const img = document.createElement('img');
		img.src = item.img || PLACEHOLDER;
		img.alt = item.title + ' thumbnail';

		const meta = document.createElement('div');
		meta.className = 'meta';
		const title = document.createElement('div');
		title.className = 'title';
		title.textContent = item.title;
		const sub = document.createElement('div');
		sub.className = 'sub';
		sub.textContent = item.type + (item.desc ? ' — ' + item.desc : '');

		meta.appendChild(title);
		meta.appendChild(sub);
		div.appendChild(img);
		div.appendChild(meta);
		suggestionsEl.appendChild(div);
	}
	updateFocusStyles();
}

function setFocused(idx) {
	focusedIndex = idx;
	updateFocusStyles();
}

function updateFocusStyles() {
	const items = suggestionsEl.querySelectorAll('.suggestion-item');
	for (let i = 0; i < items.length; i++) {
		const el = items[i];
		if (i === focusedIndex) {
			el.classList.add('focused');
			el.setAttribute('aria-selected', 'true');
			el.scrollIntoView({ block: 'nearest' });
			// announce active for aria
			suggestionsEl.setAttribute('aria-activedescendant', el.id);
		} else {
			el.classList.remove('focused');
			el.setAttribute('aria-selected', 'false');
		}
	}
}

function chooseItem(idx) {
	const item = filtered[idx];
	if (!item) return;
	input.value = item.title;
	closeSuggestions();
	// Open detail modal for polished presentation
	openDetailModal(item);
}

function closeSuggestions() {
	suggestionsEl.classList.add('hidden');
	focusedIndex = -1;
}

const debouncedSearch = debounce((q) => searchAndRender(q), 300);

input.addEventListener('input', (e) => {
	const q = (e.target.value || '').trim();
	debouncedSearch(q);
});

// keyboard navigation
input.addEventListener('keydown', (e) => {
	if (suggestionsEl.classList.contains('hidden')) return;
	if (e.key === 'ArrowDown') {
		e.preventDefault();
		if (focusedIndex < filtered.length - 1) setFocused(focusedIndex + 1);
		else setFocused(0);
	} else if (e.key === 'ArrowUp') {
		e.preventDefault();
		if (focusedIndex > 0) setFocused(focusedIndex - 1);
		else setFocused(filtered.length - 1);
	} else if (e.key === 'Enter') {
		e.preventDefault();
		if (focusedIndex >= 0) chooseItem(focusedIndex);
		else if (filtered.length === 1) chooseItem(0);
	} else if (e.key === 'Escape') {
		closeSuggestions();
	}
});

// Close when clicking outside
document.addEventListener('click', (e) => {
	if (!e.target.closest('.search-container')) {
		closeSuggestions();
	}
});

// Accessibility: when input loses focus, keep suggestions open if they clicked on one (handled by mousedown). Otherwise close.
input.addEventListener('blur', () => {
	setTimeout(() => {
		if (!(document.activeElement?.closest?.('.suggestions'))) {
			closeSuggestions();
		}
	}, 150);
});

// Initialize hidden state
suggestionsEl.classList.add('hidden');

/* Progress panel UI */
const openProgressBtn = document.getElementById('openProgress');
let progressPanel = null;
function ensureProgressPanel() {
	if (progressPanel) return progressPanel;
	progressPanel = document.createElement('div');
	progressPanel.className = 'progress-panel';
	progressPanel.id = 'progressPanel';
	progressPanel.innerHTML = `
		<div class="panel-header">
			<h3>Development Progress</h3>
			<button id="closeProgress" class="small">Close</button>
		</div>
		<ul class="progress-list" id="progressList"></ul>
	`;
	document.body.appendChild(progressPanel);
	document.getElementById('closeProgress').addEventListener('click', () => {
		progressPanel.classList.remove('open');
		openProgressBtn.setAttribute('aria-expanded', 'false');
	});
	return progressPanel;
}

function loadInitialTodos() {
	try {
		const raw = document.getElementById('initialTodos').textContent;
		const parsed = JSON.parse(raw);
		// Merge with any saved local state
		const saved = JSON.parse(localStorage.getItem('mf_todos') || 'null');
		let items = parsed;
		if (saved && Array.isArray(saved)) {
			// keep same ids, replace statuses from saved
			const map = new Map(saved.map(i => [i.id, i]));
			items = parsed.map(i => ({ ...i, status: (map.get(i.id)?.status) || i.status }));
		}
		return items;
	} catch (err) {
		console.error('Failed to load initial todos:', err);
		return [];
	}
}

let todoItems = loadInitialTodos();

function renderProgressPanel() {
	const panel = ensureProgressPanel();
	const listEl = panel.querySelector('#progressList');
	listEl.innerHTML = '';
	for (const item of todoItems) {
		const li = document.createElement('li');
		li.className = 'progress-item';
		li.innerHTML = `
			<div class="meta">
				<div class="title">${escapeHtml(item.title)}</div>
				<div class="desc" style="font-size:12px;color:#6b7280">${escapeHtml(item.description)}</div>
			</div>
			<div class="controls">
				<div class="chip ${statusClass(item.status)}">${item.status.replaceAll('-', ' ')}</div>
				<button class="small" data-id="${item.id}" data-action="next">Next</button>
			</div>
		`;
		listEl.appendChild(li);
	}
	// wire buttons
	for (const btn of panel.querySelectorAll('button[data-action="next"]')) {
		btn.addEventListener('click', (e) => {
			const id = Number(btn.dataset.id);
			advanceStatus(id);
		});
	}
}

function escapeHtml(s) {
	const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
	return String(s).replaceAll(/[&<>'"]/g, (c) => chars[c]);
}

function statusClass(status) {
	if (status === 'completed') return 'completed';
	if (status === 'in-progress') return 'in-progress';
	return 'not-started';
}

function advanceStatus(id) {
	const idx = todoItems.findIndex(i => i.id === id);
	if (idx === -1) return;
	const cur = todoItems[idx].status;
	let next;
	if (cur === 'not-started') next = 'in-progress';
	else if (cur === 'in-progress') next = 'completed';
	else next = 'not-started';
	todoItems[idx].status = next;
	// persist locally
	localStorage.setItem('mf_todos', JSON.stringify(todoItems));
	renderProgressPanel();
	showToast('Progress updated locally. Ask me to sync to the tracker when ready.');
}

openProgressBtn.addEventListener('click', () => {
	const panel = ensureProgressPanel();
	panel.classList.toggle('open');
	const expanded = panel.classList.contains('open');
	openProgressBtn.setAttribute('aria-expanded', expanded.toString());
	if (expanded) renderProgressPanel();
});

function showToast(msg) {
	let t = document.getElementById('mf_toast');
	if (!t) {
		t = document.createElement('div');
		t.id = 'mf_toast';
		t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:26px;background:#111;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;opacity:0.95';
		document.body.appendChild(t);
	}
	t.textContent = msg;
	setTimeout(() => { if (t) t.remove(); }, 2200);
}

/* Modal handling */
const detailModal = document.getElementById('detailModal');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalClose = document.getElementById('modalClose');
const modalPoster = document.getElementById('modalPoster');
const modalTitle = document.getElementById('modalTitle');
const modalType = document.getElementById('modalType');
const modalDesc = document.getElementById('modalDesc');
const modalEpisodes = document.getElementById('modalEpisodes');
const watchStatusSelect = document.getElementById('watchStatus');
const currentEpisodeInput = document.getElementById('currentEpisode');
const episodeDisplay = document.getElementById('episodeDisplay');
const durationInfo = document.getElementById('durationInfo');
const addToWatchlistBtn = document.getElementById('addToWatchlistBtn');

let currentModalItem = null;

function openDetailModal(item) {
	currentModalItem = item;
	modalPoster.src = item.img || PLACEHOLDER;
	modalTitle.textContent = item.title;
	modalType.textContent = item.type || '';
	modalDesc.textContent = item.desc || '';
	
	// Reset progress fields
	watchStatusSelect.value = 'Plan to Watch';
	currentEpisodeInput.value = '0';
	
	// Fetch episode info if anime
	if (item.id?.startsWith('anime-')) {
		const malId = item.id.replace('anime-', '');
		fetchAnimeDetails(malId);
	} else {
		modalEpisodes.textContent = '';
		episodeDisplay.textContent = 'of ? episodes';
		durationInfo.textContent = '';
	}
	
	detailModal.setAttribute('aria-hidden', 'false');
	// trap focus: focus close button
	modalClose.focus();
	document.body.style.overflow = 'hidden';
}

async function fetchAnimeDetails(malId) {
	try {
		const externalId = `anime-${malId}`;
		// Use backend proxy instead of calling Jikan directly
		const res = await fetch(`http://localhost:4000/api/shows/${externalId}/episodes`);
		if (!res.ok) {
			// Fallback to Jikan if backend not available
			const fallbackRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}`);
			if (!fallbackRes.ok) throw new Error('Failed to fetch anime details');
			const data = await fallbackRes.json();
			const anime = data.data;
			const episodes = anime.episodes || 0;
			const aired = anime.aired?.string || 'Unknown';
			
			modalEpisodes.textContent = `Episodes: ${episodes || 'TBA'}`;
			episodeDisplay.textContent = episodes ? `of ${episodes} episodes` : 'of ? episodes';
			durationInfo.textContent = `Aired: ${aired} | Status: ${anime.status || 'N/A'}`;
			return;
		}
		
		const data = await res.json();
		const episodes = data.episodes || 0;
		
		// Fetch full anime info from Jikan for aired date and status
		const fullRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}`);
		if (fullRes.ok) {
			const fullData = await fullRes.json();
			const anime = fullData.data;
			const aired = anime.aired?.string || 'Unknown';
			
			modalEpisodes.textContent = `Episodes: ${episodes || 'TBA'}`;
			episodeDisplay.textContent = episodes ? `of ${episodes} episodes` : 'of ? episodes';
			durationInfo.textContent = `Aired: ${aired} | Status: ${anime.status || 'N/A'}`;
		} else {
			modalEpisodes.textContent = `Episodes: ${episodes || 'TBA'}`;
			episodeDisplay.textContent = episodes ? `of ${episodes} episodes` : 'of ? episodes';
		}
	} catch (err) {
		console.error('Error fetching anime details', err);
		modalEpisodes.textContent = '';
		durationInfo.textContent = '';
	}
}

addToWatchlistBtn.addEventListener('click', async () => {
	if (!currentModalItem) return;
	const token = localStorage.getItem('mf_token');
	if (!token) {
		showToast('Please sign in first. Visit /auth.html or /frontend/auth.html');
		return;
	}
	
	const status = watchStatusSelect.value;
	const external_id = currentModalItem.id;
	const title = currentModalItem.title;
	const type = currentModalItem.type === 'Anime' ? 'anime' : 'movie';
	const img = currentModalItem.img;
	
	try {
		const res = await fetch('http://localhost:4000/api/watchlist', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${token}`
			},
			body: JSON.stringify({
				external_id,
				title,
				type,
				img,
				status
			})
		});
		
		if (!res.ok) throw new Error('Failed to add to watchlist');
		await res.json(); // consume response even if unused
		
		// Also add initial progress entry if episode count is set
		const currentEp = Number(currentEpisodeInput.value) || 0;
		if (currentEp > 0) {
			const progRes = await fetch('http://localhost:4000/api/progress', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({
					external_id,
					episode_number: currentEp
				})
			});
			if (progRes.ok) {
				showToast(`Added "${title}" to watchlist (${currentEp} episodes watched)`);
			} else {
				showToast(`Added "${title}" to watchlist`);
			}
		} else {
			showToast(`Added "${title}" to watchlist`);
		}
		
		closeDetailModal();
	} catch (err) {
		console.error('Error adding to watchlist', err);
		showToast('Error adding to watchlist. Check console and ensure backend is running.');
	}
});

function closeDetailModal() {
	detailModal.setAttribute('aria-hidden', 'true');
	document.body.style.overflow = '';
	currentModalItem = null;
}

modalClose.addEventListener('click', closeDetailModal);
modalBackdrop.addEventListener('click', closeDetailModal);
document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && detailModal.getAttribute('aria-hidden') === 'false') {
		closeDetailModal();
	}
});

// Prevent focus from escaping modal when open (simple trap)
modalClose.addEventListener('keydown', (e) => {
	if (e.key === 'Tab' && !e.shiftKey) {
		e.preventDefault();
		// move focus to first focusable in modal if needed; modal has only close button for now
		modalClose.focus();
	}
});

// Update episode display when input changes
currentEpisodeInput.addEventListener('input', () => {
	const regex = /(\d+)/;
	const match = regex.exec(episodeDisplay.textContent);
	if (match) {
		episodeDisplay.textContent = `of ${match[1]} episodes`;
	}
});

