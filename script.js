// CONFIGURATION
const SUPABASE_URL = 'https://qzqzepadobzbytxcbpxc.supabase.co'; 
const SUPABASE_KEY = 'sb_publishable_kBCbjgobzshNxGXa62UWHg_yh8Hluu1';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ADMIN_EMAIL = "sidymakhtarsy98@gmail.com"; 
let currentUserProfile = null;

// --- AUTHENTIFICATION ---
async function handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) alert("Erreur : " + error.message);
    else checkUser();
}

async function handleSignup() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const username = document.getElementById('username').value;
    const playerId = document.getElementById('player_id').value;

    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) return alert(error.message);

    if (data.user) {
        const userRole = (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) ? 'admin' : 'player';
        await supabaseClient.from('profiles').insert([
            { id: data.user.id, username: username, player_id: playerId, points: 0, role: userRole }
        ]);
        alert("🇸🇳 Inscription réussie !");
    }
}

async function handleLogout() {
    await supabaseClient.auth.signOut();
    window.location.reload();
}

// --- GESTION DES SALLES (MATCHMAKING) ---

async function createNewRoom() {
    if (!currentUserProfile) return alert("Connecte-toi d'abord !");
    
    const { error } = await supabaseClient.from('rooms').insert([{
        host_id: currentUserProfile.id,
        players: [currentUserProfile.username],
        status: 'waiting'
    }]);

    if (error) alert("Erreur lors de la création : " + error.message);
    else fetchRooms(); // Rafraîchir l'affichage
}

async function fetchRooms() {
    const { data: rooms, error } = await supabaseClient
        .from('rooms')
        .select('*')
        .neq('status', 'finished');

    const container = document.getElementById('room-list');
    if (!container) return;
    container.innerHTML = "";

    if (rooms) {
        rooms.forEach(room => {
            const div = document.createElement('div');
            div.className = "match-card";
            div.innerHTML = `
                <p>Match de <b>${room.players[0]}</b> (${room.players.length}/6)</p>
                <button onclick="joinMatch('${room.id}')" class="btn-main">REJOINDRE</button>
            `;
            container.appendChild(div);
        });
    }
}

// --- VÉRIFICATION ET CLASSEMENT ---

async function checkUser() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
        const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', user.id).single();
        currentUserProfile = profile;

        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('game-section').style.display = 'block';
        document.getElementById('logout-btn-floating').style.display = 'block';
        document.getElementById('auth-status').innerText = `${profile.username} (${profile.role.toUpperCase()})`;
        
        fetchRooms();
    }
}

async function fetchLeaderboard() {
    const { data: players } = await supabaseClient.from('profiles').select('*').order('points', { ascending: false });
    const container = document.getElementById('leaderboard');
    if (container && players) {
        container.innerHTML = players.map((p, i) => `
            <div class="player-row">
                <span>#${i+1} ${p.username} ${p.role === 'admin' ? '⭐' : ''}</span>
                <span style="color:var(--sn-yellow)">${p.points} PTS</span>
            </div>
        `).join('');
    }
}

// Temps réel
supabaseClient.channel('any').on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, fetchRooms).subscribe();

checkUser();
fetchLeaderboard();