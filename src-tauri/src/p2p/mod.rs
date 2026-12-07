// P2P Mesh module using libp2p

use libp2p::{
    gossipsub, identify, kad, noise, ping, relay, swarm::NetworkBehaviour, tcp, yamux, Multiaddr,
};
use std::sync::Arc;
use tokio::sync::RwLock;

static MESH_STATE: once_cell::sync::Lazy<Arc<RwLock<Option<MeshState>>>> =
    once_cell::sync::Lazy::new(|| Arc::new(RwLock::new(None)));

struct MeshState {
    swarm: libp2p::Swarm<MeshBehaviour>,
    peer_id: libp2p::PeerId,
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

pub async fn init() -> Result<(), String> {
    use libp2p::identity::Keypair;

    let local_key = Keypair::generate_ed25519();
    let peer_id = libp2p::PeerId::from(local_key.public());

    let transport = libp2p::SwarmBuilder::new(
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

    swarm
        .listen_on("/ip4/0.0.0.0/tcp/0".parse().map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;

    let topics = vec!["phantom/messages", "phantom/voice", "phantom/presence"];
    for topic in &topics {
        swarm
            .behaviour_mut()
            .gossipsub
            .subscribe(&gossipsub::IdentTopic::new(topic))
            .map_err(|e| e.to_string())?;
    }

    let state = MeshState { swarm, peer_id };
    *MESH_STATE.write().await = Some(state);

    Ok(())
}

pub async fn publish(topic: &str, data: Vec<u8>) -> Result<(), String> {
    let state = MESH_STATE.read().await;
    if let Some(state) = state.as_ref() {
        state
            .swarm
            .behaviour_mut()
            .gossipsub
            .publish(gossipsub::IdentTopic::new(topic), data)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}