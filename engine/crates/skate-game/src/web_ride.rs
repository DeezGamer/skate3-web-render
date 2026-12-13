//! Browser controls share the game's travel targets and the native session
//! marker. Only authored IDs cross into the game. No arbitrary coordinates.
use crate::{
    graphics_menu::Menu, modding::vehicles::Vehicles, physics::{GamePhysics, SkaterRuntime},
    replay::Replay, session_marker::SessionMarker, teleport_menu::Travel,
};
use bevy::prelude::*;
use skate_core::physics::board::BodyId;
use std::cell::RefCell;
use wasm_bindgen::prelude::wasm_bindgen;

#[derive(Default)]
struct BrowserRide {
    sample: [f32; 12],
    available: Vec<String>,
    // Only one action should win if controls are mashed between ticks.
    request: Option<Action>,
    result: Option<String>,
    enabled: bool,
    marker_enabled: bool,
}

enum Action {
    Start,
    Stop(String),
    Save,
    Return,
}
thread_local! {
    static RIDE: RefCell<BrowserRide> = RefCell::new(BrowserRide::default());
}

#[wasm_bindgen(js_name = readRide)]
pub fn read_ride() -> Vec<f32> {
    RIDE.with_borrow(|s| s.sample.to_vec())
}

#[wasm_bindgen(js_name = rideEvent)]
pub fn ride_event() -> Option<String> {
    RIDE.with_borrow_mut(|s| s.result.take())
}

#[wasm_bindgen(js_name = returnToStart)]
pub fn return_to_start() {
    RIDE.with_borrow_mut(|s| s.request = Some(Action::Start));
}

#[wasm_bindgen(js_name = pickStart)]
pub fn pick_start(id: &str) -> bool {
    RIDE.with_borrow_mut(|s| {
        if !s.enabled || !s.available.iter().any(|v| v == id) {
            return false;
        }
        s.request = Some(Action::Stop(id.into()));
        true
    })
}

fn marker(action: Action) -> bool {
    RIDE.with_borrow_mut(|s| {
        if !s.enabled || !s.marker_enabled {
            return false;
        }
        s.request = Some(action);
        true
    })
}
#[wasm_bindgen(js_name = markSpot)]
pub fn mark_spot() -> bool {
    marker(Action::Save)
}
#[wasm_bindgen(js_name = retrySpot)]
pub fn retry_spot() -> bool {
    marker(Action::Return)
}

pub(crate) fn set_stops(stops: Vec<String>) {
    RIDE.with_borrow_mut(|s| {
        s.available = stops;
        s.result = None;
        s.request = None;
    });
}

pub(crate) fn event(name: &str) {
    RIDE.with_borrow_mut(|s| s.result = Some(name.to_owned()));
}

pub(crate) fn take_marker_request() -> (bool, bool) {
    RIDE.with_borrow_mut(|s| {
        let save = matches!(s.request, Some(Action::Save));
        let retry = matches!(s.request, Some(Action::Return));
        if save || retry {
            s.request = None;
        }
        (save, retry)
    })
}

// Read the last completed frame. Simulation time already accounts for pause,
// rate changes and substeps. JS samples this at its own, lower frequency.
pub(crate) fn sync(
    physics: Res<GamePhysics>, mut skater: ResMut<SkaterRuntime>,
    travel: Res<Travel>, menu: Res<Menu>, replay: Res<Replay>, vehicles: Res<Vehicles>,
    marker: Option<Res<SessionMarker>>,
) {
    let physical = &skater.player_input.physical;
    let i = BodyId::Deck.index();
    let deck = physics.board.part_transforms()[i];
    let v = physics.board.bodies()[i].rates.linear_velocity;
    let mut pos = [deck.translation.x, deck.translation.y, deck.translation.z];
    if physical.state.category_12 == 500 {
        pos.copy_from_slice(&skater.animated_skeleton.roots.animation_to_world[3][..3]);
    }
    let blocked = travel.open || menu.open || replay.active || vehicles.occupied();
    let mark = marker.as_ref().and_then(|m| m.position());
    let point = mark.unwrap_or_default();
    let sample = [
        physics.simulation_elapsed_us() as f32 / 1_000_000.,
        pos[0], pos[1], pos[2],
        (v.x * v.x + v.y * v.y + v.z * v.z).sqrt(),
        physical.state.state_16 as f32,
        u8::from(physics.board_wiping_out) as f32,
        u8::from(mark.is_some()) as f32, point[0], point[2],
        u8::from(blocked) as f32,
        deck.basis.columns[2][0].atan2(deck.basis.columns[2][2]),
    ];
    RIDE.with_borrow_mut(|s| {
        s.sample = sample;
        s.enabled = !blocked;
        s.marker_enabled = marker.is_some();
        if blocked {
            if s.request.take().is_some() {
                s.result = Some("blocked".into());
            }
            return;
        }
        if skater.player_input.pending_teleport().is_some() {
            return;
        }
        let (target, id) = match &s.request {
            Some(Action::Start) => (Some(skater.park_start), None),
            Some(Action::Stop(id)) => (travel.stop(id), Some(id.clone())),
            _ => return,
        };
        s.request = None;
        if let Some(m) = target {
            if skater.travel_to(m).is_ok() {
                if let Some(id) = id {
                    skater.park_start = m;
                    s.result = Some(format!("stop:{id}"));
                } else {
                    s.result = Some("start".into());
                }
                return;
            }
        }
        s.result = Some("blocked".into());
    });
}
