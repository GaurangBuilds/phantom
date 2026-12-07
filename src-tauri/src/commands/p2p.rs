// P2P Mesh commands (libp2p)

use tauri::{AppHandle, Emitter, Manager};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Debug, Serialize, Deserialize)]
pub struct PeerInfo {
    pub peer_id: String,
    pub multiaddrs: Vec<String>,
    pub connected: bool,
    pub last_seen: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MeshStatus {
    pub peer_id: String,
    pub connected_peers: usize,
    pub listening_addresses: Vec<String>,
    pub gossipsub_topics: Vec<String>,
}

static MESH_STATE: once_cell::sync::Lazy<Arc<RwLock<Option<MeshState>>>> =
    once_cell::sync::Lazy::new(|| Arc::new(RwLock::new(None)));

struct MeshState {
    swarm: libp2p::Swarm<libp2p::Behaviour>,
    peer_id: libp2p::PeerId,
}

#[tauri::command]
pub async fn start_mesh(app: AppHandle) -> Result<MeshStatus, String> {
    use libp2p::{
        gossipsub, identify, kad, noise, ping, relay, swarm::NetworkBehaviour, tcp, yamux, Multiaddr,
    };
    use libp2p::swarm::{SwarmBuilder, SwarmEvent};

    let local_key = libp2p::identity::Keypair::generate_ed25519();
    let peer_id = libp2p::PeerId::from(local_key.public());

    let transport = SwarmBuilder::new(
        libp2p::tcp::tokio::Transport::new(libp2p::tcp::Config::default().nodelay(true))
            .upgrade(libp2p::connection::UpgradeVersion::V1)
            .authenticate(noise::Config::new(&local_key).map_err(|e| e.to_string())?)
            .multiplex(yamux::Config::default())
            .boxed(),
        |key| {
            let noise = noise::Config::new(key).map_err(|e| e.to_string())?;
            Ok(noise)
        },
        yamux::Config::default(),
    )
    .behaviour(|key| {
        let gossipsub_config = gossipsub::ConfigBuilder::default()
            .validation_mode(gossipsub::ValidationMode::Strict)
            .build()
            .map_err(|e| e.to_string())?;

        let gossipsub = gossipsub::Behaviour::new(
            gossipsub::MessageAuthenticity::Signed(key.clone()),
            gossipsub_config,
        )
        .map_err(|e| e.to_string())?;

        let kad = kad::Behaviour::new(
            peer_id,
            kad::store::MemoryStore::new(peer_id),
        );

        let ping = ping::Behaviour::new(ping::Config::new());

        let identify = identify::Behaviour::new(identify::Config::new(
            "/phantom/1.0.0".to_string(),
            key.public(),
        ));

        let relay = relay::Behaviour::new(peer_id, Default::default());

        MeshBehaviour {
            gossipsub,
            kad,
            ping,
            identify,
            relay,
        }
    })
    .build();

    let mut swarm = transport.build();

    // Listen on all interfaces
    swarm
        .listen_on("/ip4/0.0.0.0/tcp/0".parse().map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;

    // Subscribe to gossipsub topics
    let topics = vec!["phantom/messages", "phantom/voice", "phantom/presence"];
    for topic in &topics {
        swarm
            .behaviour_mut()
            .gossipsub
            .subscribe(&gossipsub::IdentTopic::new(topic))
            .map_err(|e| e.to_string())?;
    }

    // Store state
    let state = MeshState { swarm, peer_id };
    *MESH_STATE.write().await = Some(state);

    // Spawn event loop
    let app_handle = app.clone();
    tokio::spawn(async move {
        run_mesh_event_loop(app_handle).await;
    });

    Ok(MeshStatus {
        peer_id: peer_id.to_string(),
        connected_peers: 0,
        listening_addresses: vec![],
        gossipsub_topics: topics.iter().map(|s| s.to_string()).collect(),
    })
}

#[tauri::command]
pub async fn stop_mesh() -> Result<(), String> {
    *MESH_STATE.write().await = None;
    Ok(())
}

#[tauri::command]
pub async fn get_peer_info() -> Result<Vec<PeerInfo>, String> {
    let state = MESH_STATE.read().await;
    if let Some(state) = state.as_ref() {
        let mut peers = Vec::new();
        for peer in state.swarm.behaviour().kad.kbuckets().flat_map(|b| b.iter()) {
            peers.push(PeerInfo {
                peer_id: peer.record().peer_id().to_string(),
                multiaddrs: peer.record().addresses().iter().map(|a| a.to_string()).collect(),
                connected: state.swarm.is_connected(peer.record().peer_id()),
                last_seen: chrono::Utc::now().timestamp(),
            });
        }
        Ok(peers)
    } else {
        Ok(Vec::new())
    }
}

#[tauri::command]
pub async fn connect_peer(addr: String) -> Result<(), String> {
    let mut state = MESH_STATE.write().await;
    if let Some(state) = state.as_mut() {
        let multiaddr: Multiaddr = addr.parse().map_err(|e| e.to_string())?;
        state.swarm.dial(multiaddr).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn get_mesh_status() -> Result<MeshStatus, String> {
    let state = MESH_STATE.read().await;
    if let Some(state) = state.as_ref() {
        let connected_peers = state.swarm.connected_peers().count();
        let listening_addresses: Vec<String> = state
            .swarm
            .listeners()
            .map(|a| a.to_string())
            .collect();

        Ok(MeshStatus {
            peer_id: state.peer_id.to_string(),
            connected_peers,
            listening_addresses,
            gossipsub_topics: vec![
                "phantom/messages".to_string(),
                "phantom/voice".to_string(),
                "phantom/presence".to_string(),
            ],
        })
    } else {
        Err("Mesh not started".to_string())
    }
}

async fn run_mesh_event_loop(app: AppHandle) {
    let mut state = MESH_STATE.write().await;
    if let Some(state) = state.as_mut() {
        loop {
            match state.swarm.select_next_some().await {
                SwarmEvent::NewListenAddr { address, .. } => {
                    let _ = app.emit("p2p-listening", address.to_string());
                }
                SwarmEvent::ConnectionEstablished { peer_id, .. } => {
                    let _ = app.emit("p2p-peer-connected", peer_id.to_string());
                }
                SwarmEvent::ConnectionClosed { peer_id, .. } => {
                    let _ = app.emit("p2p-peer-disconnected", peer_id.to_string());
                }
                SwarmEvent::Behaviour(event) => {
                    match event {
                        MeshBehaviourEvent::Gossipsub(gossipsub::Event::Message { message, .. }) => {
                            let _ = app.emit("p2p-message", serde_json::json!({
                                "topic": message.topic,
                                "data": String::from_utf8_lossy(&message.data),
                                "from": message.source.map(|p| p.to_string()),
                            }));
                        }
                        MeshBehaviourEvent::Kad(kad::Event::OutboundQueryProgressed { result, .. }) => {
                            if let kad::QueryResult::GetClosestPeers(Ok(peers)) = result {
                                for peer in peers {
                                    let _ = app.emit("p2p-discovered-peer", peer.to_string());
                                }
                            }
                        }
                        _ => {}
                    }
                }
                _ => {}
            }
        }
    }
}

#[derive(NetworkBehaviour)]
#[behaviour(out_event = "MeshBehaviourEvent")]
struct MeshBehaviour {
    gossipsub: gossipsub::Behaviour,
    kad: kad::Behaviour<kad::store::MemoryStore>,
    ping: ping::Behaviour,
    identify: identify::Behaviour,
    relay: relay::Behaviour,
}

#[derive(Debug)]
enum MeshBehaviourEvent {
    Gossipsub(gossipsub::Event),
    Kad(kad::Event),
    Ping(ping::Event),
    Identify(identify::Event),
    Relay(relay::Event),
}

impl From<gossipsub::Event> for MeshBehaviourEvent {
    fn from(e: gossipsub::Event) -> Self {
        MeshBehaviourEvent::Gossipsub(e)
    }
}

impl From<kad::Event> for MeshBehaviourEvent {
    fn from(e: kad::Event) -> Self {
        MeshBehaviourEvent::Kad(e)
    }
}

impl From<ping::Event> for MeshBehaviourEvent {
    fn from(e: ping::Event) -> Self {
        MeshBehaviourEvent::Ping(e)
    }
}

impl From<identify::Event> for MeshBehaviourEvent {
    fn from(e: identify::Event) -> Self {
        MeshBehaviourEvent::Identify(e)
    }
}

impl From<relay::Event> for MeshBehaviourEvent {
    fn from(e: relay::Event) -> Self {
        MeshBehaviourEvent::Relay(e)
    }
}