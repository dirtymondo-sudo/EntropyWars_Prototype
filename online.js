        function applyOnlineRules() {
            const myP = window._NET ? window._NET.myPlayer : 1;
            const otherP = myP === 1 ? 2 : 1;

            state.controllers[myP] = CTRL.LOCAL;
            state.controllers[otherP] = CTRL.REMOTE;
            /* THE ONLINE GUARD (SPELL_LIBRARY_PLAN.md §6.6): local spell mods restore to vanilla for the match (both peers run data.js as shipped) */
            if (window.EWSpellMods && typeof window.EWSpellMods.setOnline === 'function') { try { window.EWSpellMods.setOnline(true); } catch (e) { console.warn('[SpellMods] online guard', e); } }
            if (window.EWRaceMods && typeof window.EWRaceMods.setOnline === 'function') { try { window.EWRaceMods.setOnline(true); } catch (e) { console.warn('[RaceMods] online guard', e); } }   // the race editor's edits, same guard
            if (window.EWDataMods && typeof window.EWDataMods.setOnline === 'function') { try { window.EWDataMods.setOnline(true); } catch (e) { console.warn('[DataMods] online guard', e); } }   // the data panel's edits, same guard

            transitionTo(GS.PARTY_BUILDER);
            state.audioUnlocked = true;

            state.fogOfWar = true;

            state.devAutoSim = false;
            if (state.devSimTimer) {
                clearTimeout(state.devSimTimer);
                state.devSimTimer = null;
            }

            state.showPlayer2Builder = true;
        }

        function _isOnline() {
            return isOnlineMatch();
        }

        function _myPlayer() {
            return getLocalPlayer();
        }

        function _isHost() {
            return window._NET && window._NET.role === 'host';
        }

        function _isGuest() {
            return window._NET && window._NET.role === 'guest';
        }

        function _recoveryBlocked() {
            var n = window._NET;
            return !!(n && n.online && (n._recovering || n._recoveryFailed));
        }
        // Only new actions/activations wait; an already committed hit settles.
        // Deferred engine work belongs to the same state object and match.
        var _recoveryWork = new Map();
        window._ewDeferRecovery = function(key, work) {
            if (!_recoveryBlocked()) return false;
            if (!window._NET._recoveryFailed) _recoveryWork.set(key, {
                work: work, state: window._gameState, matchId: window._NET.matchId
            });
            return true;
        };
        /* THE MATCH IS DECIDED (job 05): a side won, or it is a draw. A draw is winner 0, which reads as "still playing"
           wherever only `winner` is asked: ask this instead. */
        window._ewDecided = function(s) { return !!(s && (s.winner || s._winCondition === 'draw')); };
        window._ewReleaseRecoveryWork = function(run) {
            var jobs = Array.from(_recoveryWork.values());
            _recoveryWork.clear();
            if (run) jobs.forEach(function(job) {
                if (job.state === window._gameState && job.matchId === window._NET.matchId &&
                    !job.state.winner && job.state.phase === 'battle') job.work();
            });
        };

        function _emit(evt, data) {
            /* REPLAY TAP: while a local/host match is being recorded, every
               relay-channel event (banners, cameras, walk anims, VFX, SFX —
               the whole guest presentation stream) is also written to the
               match recorder. Offline there is no socket, so this tap is the
               only consumer; online host it records AND emits. */
            if (evt === 'relay' && typeof window._ewRecRelay === 'function') {
                try { window._ewRecRelay(data); } catch (e) {}
            }
            if (evt === 'game-action' && _recoveryBlocked()) return;
            /* THE GUEST'S VIEW (online.js _ewGuestRelayFilter): the host sends the guest no beat that only happens
               inside its fog — the recorder above keeps the whole one */
            if (evt === 'relay' && _isHost() && typeof window._ewGuestRelayFilter === 'function') {
                data = window._ewGuestRelayFilter(data);
                if (!data) return;
            }
            if (evt === 'game-action' && data && window._gameState && window._gameState.shotClock) data.activationId = window._gameState.shotClock.activationId;
            if (data && window._NET) data.matchId = window._NET.matchId;
            if (window._NET && window._NET.socket && window._NET.socket.connected) window._NET.socket.emit(evt, data);
        }

        /* True while the match recorder is capturing (see the MATCH REPLAY
           section at the bottom of this file). Referenced by every host-emit
           guard so the presentation stream is generated even offline. */
        function _ewRecOn() {
            var R = window._EW_REC;
            return !!(R && R.active);
        }

        /* Opening-cinematic skip vote (battle.js playOpeningCinematic): each
           player's click sends one of these; the intro only skips when EVERY
           player has voted. */
        window._ewSendIntroSkip = function () {
            _emit('relay', { type: 'intro-skip', from: (window._NET && window._NET.myPlayer) || 0 });
        };

        function showVsSplash(callback) {
            if (!ONLINE_RULES.active) {
                if (callback) callback();
                return;
            }
            const overlay = document.getElementById('vsSplashOverlay');
            if (!overlay) {
                if (callback) callback();
                return;
            }

            function teamSprites(player) {
                const units = state.units.filter(u => u.player === player);
                return units.map(u => {
                    const src = (typeof compositeSprite === 'function') ? compositeSprite(u.race, u.equipment) : null;
                    if (!src) {
                        const raceSrc = (typeof RACE_SPRITES !== 'undefined') ? RACE_SPRITES[u.race] : null;
                        return raceSrc ? `<div style="width:40px;height:40px;background-image:url('${raceSrc}');background-size:contain;background-position:center;background-repeat:no-repeat;image-rendering:pixelated"></div>` : `<div style="width:40px;height:40px;background:var(--surface);border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:18px">⚔</div>`;
                    }
                    return `<div style="width:40px;height:40px;background-image:url('${src}');background-size:contain;background-position:center;background-repeat:no-repeat;image-rendering:pixelated"></div>`;
                }).join('');
            }

            const viewer = getViewerPlayer();
            const myLabel = viewer === 1 ? 'Player 1' : 'Player 2';
            const oppLabel = viewer === 1 ? 'Player 2' : 'Player 1';
            const myP = viewer;
            const oppP = viewer === 1 ? 2 : 1;

            overlay.innerHTML = `<div class="vs-splash-card">
        <div class="vs-team">
          <div class="vs-team-label p${myP}">${myLabel} (You)</div>
          <div class="vs-team-sprites">${teamSprites(myP)}</div>
        </div>
        <div class="vs-text">VS</div>
        <div class="vs-team">
          <div class="vs-team-label p${oppP}">${oppLabel}</div>
          <div class="vs-team-sprites">${teamSprites(oppP)}</div>
        </div>
      </div>`;

            overlay.classList.add('visible');
            playSfx('uiButtonConfirm');

            setTimeout(() => {
                overlay.classList.remove('visible');
                setTimeout(() => {
                    overlay.innerHTML = '';
                    if (callback) callback();
                }, 500);
            }, 2800);
        }

        const _origMaybeTriggerComputerTurn = maybeTriggerComputerTurn;
        maybeTriggerComputerTurn = function() {
            if (window._ewDeferRecovery('computer-turn', function() { maybeTriggerComputerTurn(); })) return;
            if (_isOnline() && _isGuest()) return;
            /* REPLAY: playback applies recorded snapshots that look like a live
               battle — the engine must stay dormant or the AI would start
               playing on top of the recording. */
            if (window._EW_REPLAY && window._EW_REPLAY.playing) return;
            return _origMaybeTriggerComputerTurn();
        };

        const _origPrepareBattle = prepareBattleStateFromCurrentBuilds;
        prepareBattleStateFromCurrentBuilds = function() {
            _origPrepareBattle();
            /* fresh match ⇒ stale intro-skip / ready / intro-done votes from
               the last one are void */
            window._ewIntroRemoteSkip = false;
            window._ewRemoteMatchReady = false;
            window._ewRemoteIntroDone = false;
            if (_isOnline()) {

                state.aiPlayer = -1;
            }
        };

        function _fixPerspectiveLabels() {
            if (!_isOnline()) return;
            const me = _myPlayer();

            const sideHead = document.querySelector('#sidebarPanel .compact-head h2');
            if (sideHead) sideHead.textContent = me === 1 ? 'Your Party' : 'Your Party';

            const ctrlHead = document.querySelector('#controlPanel .compact-head h2');
            if (ctrlHead) ctrlHead.textContent = me === 1 ? 'Opponent' : 'Opponent';

            if (me === 2) {
                const sideHg = document.querySelector('#sidebarPanel .small-team-score');
                const ctrlHg = document.querySelector('#controlPanel .small-team-score');
                if (sideHg) {
                    const countEl = sideHg.querySelector('.team-count');
                    if (countEl) countEl.textContent = document.getElementById('sideP2Held')?.textContent || '0';
                }
                if (ctrlHg) {
                    const countEl = ctrlHg.querySelector('.team-count');
                    if (countEl) countEl.textContent = document.getElementById('sideP1Held')?.textContent || '0';
                }
            }
        }

        const _onlineOrigClickTile = clickTile;
        clickTile = function(x, y, z) {
            if (_recoveryBlocked()) return;
            if (!_isOnline() || state._remoteAction) return _onlineOrigClickTile(x, y, z);
            if (state.phase === 'battle' && !state.winner) {

                if (state.activePlayer !== _myPlayer()) {
                    const u = unitAt(x, y);
                    if (u) focusUnitPanel(u.id);
                    return;
                }
                if (_isGuest()) {

                    const clickedUnit = unitAt(x, y);
                    const actingUnit = getSelectedUnit();

                    /* ── Guest quick menus (stage 3 of the TargetQuery
                       refactor, 2026-07-29) ─────────────────────────────────
                       Menu-BROWSING clicks (no armed action mode) run the REAL
                       engine clickTile locally instead of the hand-copied
                       mirror of its root branch that used to live here (the
                       fork that drifted and caused the 2026-07-28 PvP bug).
                       Everything on the engine's root branch is either
                       per-viewer UI — the quick-menu anchors
                       _enemyActionTargetId / _tileActionTarget are on the
                       state-sync skip list (_guestUIKeys), plus focus, cursor
                       SFX, camera shots — or an engine mutator the wrappers
                       below already relay to the host (selectUnit; doAttack
                       via the in-reach enemy-deployable shortcut). The engine
                       applies its own input freezes (_actionExecuting →
                       _netGuestViewer bail, cinematics, fog computed with
                       state.activePlayer = this guest), so the gates can never
                       drift apart again: one implementation, host and guest.
                       Armed-action clicks below still RELAY — they mutate
                       authoritative match state and must execute on the
                       host. */
                    if (!state.actionMode) {
                        return _onlineOrigClickTile(x, y, z);
                    }

                    /* the exact sprite the renderer resolved wins over the
                       ground unit (stacked columns) — same rule as the engine */
                    let _qmUnit = null;
                    if (state._clickedUnitId != null) {
                        const _qmDirect = state.units.find(function(u) { return u.id === state._clickedUnitId && !u.dead && !u._dying; });
                        if (_qmDirect && _qmDirect.x === x && _qmDirect.y === y) _qmUnit = _qmDirect;
                    }
                    if (!_qmUnit) _qmUnit = clickedUnit;

                    /* fog: an armed click into the murk still relays below and
                       re-runs the engine's own gate host-side with this
                       player's fog — but never open a unit menu here for a
                       sprite the guest cannot actually see */
                    let _qmVisible = true;
                    if (state.fogOfWar && typeof computeVisibleTiles === 'function' && typeof posKey === 'function') {
                        try { _qmVisible = computeVisibleTiles(state.activePlayer).has(posKey(x, y)); } catch (e) {}
                    }

                    const _qmTarget = (state.actionMode === 'move' && _qmVisible && actingUnit
                        && typeof window._moveClickMenuTarget === 'function')
                        ? window._moveClickMenuTarget(actingUnit, x, y, _qmUnit) : null;
                    if (_qmTarget) {
                        /* move mode, clicked a unit or the Cube → engine parity:
                           drop the mode and open that target's quick menu (the
                           engine's own helpers — pure viewer-local UI) */
                        if (_qmTarget.unit && typeof _exitModeAndShowUnitMenu === 'function'
                            && _exitModeAndShowUnitMenu(actingUnit, _qmTarget.unit)) return;
                        if (_qmTarget.tile && typeof window._exitModeAndShowTileMenu === 'function'
                            && window._exitModeAndShowTileMenu(actingUnit, x, y, z)) return;
                        if (_qmTarget.unit) focusUnitPanel(_qmTarget.unit.id);
                    } else if (clickedUnit) {
                        focusUnitPanel(clickedUnit.id);
                    }

                    /* THE GUEST PICK (battle.js _ewGuestBoardPick, PvP playtest 2026-10-23): an attack / unit-spell /
                       targeted-item click takes the engine's own pick — a list row is picked or confirmed like that
                       row, a click off the list is refused — instead of arming a pick on whatever tile was clicked */
                    if (actingUnit && !_qmTarget && typeof window._ewGuestBoardPick === 'function'
                        && window._ewGuestBoardPick(actingUnit, x, y, z, _qmVisible ? _qmUnit : null)) return;

                    const sentActionMode = state.actionMode;
                    const sentPendingTarget = state.pendingTarget;
                    _emit('game-action', {
                        type: 'clickTile',
                        x,
                        y,
                        _ctx: {
                            selectedUnitId: state.selectedUnitId,
                            actionMode: state.actionMode,
                            selectedTool: state.selectedTool,
                            pendingTarget: state.pendingTarget,
                            comboPartner: state.comboPartner ? state.comboPartner.id : null,
                            buildTool: state._buildTool || null
                        }
                    });

                    if (sentActionMode === 'build') {

                        /* Build is single-click (no confirm step) and the mode
                           STAYS armed for the next block — mirror that locally:
                           instant work-swing feedback, no pendingTarget, keep
                           Build mode so the guest can keep clicking. The
                           authoritative terrain edit arrives with the sync. */
                        if (actingUnit) _guestActionFeedback('attack', actingUnit, x, y);
                        state.pendingTarget = null;
                        renderBattleSelectionUI({
                            includeBoard: false
                        });
                        scheduleBoardRender();
                    } else if (sentActionMode && sentActionMode !== 'move') {

                        if (sentPendingTarget && sentPendingTarget.x === x && sentPendingTarget.y === y) {

                            /* Confirming click — the host will execute this
                               action. Fire the local cosmetics now so the
                               confirm doesn't feel like a dead click. */
                            if (actingUnit) {
                                var _fbKind = sentActionMode === 'attack' ? 'attack'
                                    : sentActionMode === 'spell' ? 'spell'
                                    : sentActionMode === 'item' ? 'item'
                                    : (sentActionMode === 'jump' || sentActionMode === 'climb') ? 'jump'
                                    : null;
                                if (_fbKind) _guestActionFeedback(_fbKind, actingUnit, x, y);
                                if (_fbKind === 'attack' && typeof window._ewMenuAtkPending === 'function') window._ewMenuAtkPending(actingUnit, x, y, sentPendingTarget.z);
                            }

                            /* THE GUEST HELD PICK (PvP playtest 2026-11-09): a confirmed pick step (Teleport's unit) keeps the
                               spell armed for the landing click; the host's pick arrives by state-sync */
                            var _cfSpell = null, _cfStep = null;
                            if (sentActionMode === 'spell' && actingUnit) {
                                _cfSpell = (actingUnit.spells || []).concat(actingUnit._raceAbilities || [])
                                    .find(function(s) { return s && s.name === state.selectedTool; }) || null;
                                _cfStep = _guestHeldPickStep(actingUnit, _cfSpell, x, y);
                            }
                            if (_cfStep) {
                                window._ewGuestHeldPick = (_cfStep === 'tpCancel') ? null
                                    : { unitId: actingUnit.id, tool: _cfSpell.name, kind: _cfStep, t: Date.now() };
                                _guestHoldSpellArmed(_cfSpell.name);
                                return;
                            }
                            state.actionMode = null;
                            state.actionMenuView = 'root';
                            state.selectedTool = null;
                            state.pendingTarget = null;
                            state.comboPartner = null;
                            renderBattleSelectionUI({
                                includeBoard: false
                            });
                            scheduleBoardRender();
                        } else {

                            state.pendingTarget = {
                                x,
                                y,
                                mode: sentActionMode,
                                tool: state.selectedTool,
                                viaHover: false
                            };
                            renderBattleSelectionUI({
                                includeBoard: false
                            });
                            scheduleBoardRender();
                        }
                    } else if (sentActionMode === 'move') {

                        /* Instant move feedback — footstep + a destination
                           hologram — but only for a tile the engine will
                           actually accept, so the ghost never lies. Legal
                           tiles come from the ONE validity oracle
                           (GAME.TargetQuery), not a local re-derivation. */
                        var _tqMove = window.GAME && window.GAME.TargetQuery;
                        if (actingUnit && _tqMove) {
                            try {
                                var _mvTiles = _tqMove.moveTiles(actingUnit);
                                if (_mvTiles && _mvTiles.some(function(t) { return t.x === x && t.y === y; })) {
                                    _guestActionFeedback('move', actingUnit, x, y);
                                }
                            } catch (e) {}
                        }

                        state.actionMode = null;
                        state.actionMenuView = 'root';
                        state.selectedTool = null;
                        state.pendingTarget = null;
                        renderBattleSelectionUI({
                            includeBoard: false
                        });
                        scheduleBoardRender();
                    }
                    return;
                }
            }
            _onlineOrigClickTile(x, y, z);
            if (state.phase === 'battle' && window._broadcastState) window._broadcastState();
        };

        const _onlineOrigSelectUnit = selectUnit;
        selectUnit = function(unitId, opts) {
            if (!_isOnline() || state._remoteAction) return _onlineOrigSelectUnit(unitId, opts);
            const u = state.units.find(function(u) {
                return u.id === unitId;
            });
            if (!u || u.dead) return;

            if (u.player !== _myPlayer()) {
                focusUnitPanel(unitId);
                return;
            }

            if (state.phase === 'battle' && state.activePlayer !== _myPlayer()) {
                focusUnitPanel(unitId);
                return;
            }

            state._remoteAction = true;
            _onlineOrigSelectUnit(unitId, opts);
            state._remoteAction = false;

            if (_isGuest()) {
                _emit('game-action', {
                    type: 'selectUnit',
                    id: unitId
                });
            } else {
                if (window._broadcastState) window._broadcastState();
            }
        };

        const _origSetTool = setTool;
        setTool = function(mode, toolName) {
            if (!_isOnline() || state._remoteAction) return _origSetTool(mode, toolName);
            if (state.activePlayer !== _myPlayer()) return;
            /* THE GUEST HELD PICK: another pick before the grab / unit pick arrived drops the wait for it */
            if (window._ewGuestHeldPick && !(mode === 'spell' && window._ewGuestHeldPick.tool === toolName)) window._ewGuestHeldPick = null;

            _origSetTool(mode, toolName);
            if (_isGuest()) {
                _emit('game-action', {
                    type: 'setTool',
                    mode,
                    toolName
                });
            } else {
                if (window._broadcastState) window._broadcastState();
            }
        };

        const _onlineOrigSetActionMode = setActionMode;
        setActionMode = function(mode) {
            if (!_isOnline() || state._remoteAction) return _onlineOrigSetActionMode(mode);
            if (state.activePlayer !== _myPlayer()) return;
            if (window._ewGuestHeldPick && mode !== 'spell') window._ewGuestHeldPick = null;   // THE GUEST HELD PICK (above)

            _onlineOrigSetActionMode(mode);
            if (_isGuest()) {
                _emit('game-action', {
                    type: 'setActionMode',
                    mode
                });
            } else {
                if (window._broadcastState) window._broadcastState();
            }
        };

        const _origTriggerEndTurn = triggerEndTurn;
        triggerEndTurn = function() {
            if (_recoveryBlocked()) return;
            if (!_isOnline() || state._remoteAction) return _origTriggerEndTurn();
            if (state.activePlayer !== _myPlayer()) return;
            if (_isGuest()) {
                _emit('game-action', {
                    type: 'triggerEndTurn',
                    _selectedUnitId: state.selectedUnitId,
                    timeout: !!state._shotClockTimeoutEnd   // battle.js _shotClockExpired: the host logs it
                });
                return;
            }
            _origTriggerEndTurn();
            if (window._broadcastState) window._broadcastState();
        };

        /* THE PRESS, SEEN BY THE GUEST (PvP playtest 2026-10-24): the "+2 AP — Free action!" line is a host-side dialogue,
           so the guest only ever got the float. The line is relayed ('press-feedback'); the floats keep their own relay. */
        if (typeof _showPressFeedback === 'function') {
            const _origShowPressFeedback = _showPressFeedback;
            _showPressFeedback = function(unit, res) {
                _origShowPressFeedback(unit, res);
                if (!unit || !res || !_isOnline() || !_isHost() || state.phase !== 'battle') return;
                /* THE AP TALLY (mondo 2026-11-13): the corner stack is a host-side draw; its lines ride this relay */
                if (typeof _pressDialogueLine !== 'function' || (!_pressDialogueLine(res) && !res._tally)) return;
                _emit('relay', {
                    type: 'press-feedback', unitId: unit.id, x: unit.x, y: unit.y,
                    pressed: res.pressed ? 1 : 0, apDelta: res.apDelta || 0, entropyOverflow: res.entropyOverflow || 0,
                    penalty: res.penalty ? 1 : 0, pressDenied: res.pressDenied ? 1 : 0,
                    tally: res._tally || null
                });
            };
        }

        /* THE AP TALLY's first beat (mondo 2026-11-13): the word that lands in the corner with the hit is a host-side
           draw — relayed, and the guest's own copy asks its own fog. */
        if (typeof _acApTallyPre === 'function') {
            const _origAcApTallyPre = _acApTallyPre;
            _acApTallyPre = function(d) {
                const r = _origAcApTallyPre(d);
                if (d && _isOnline() && _isHost() && state.phase === 'battle') {
                    _emit('relay', { type: 'ap-tally-pre', player: d.player, unitId: d.unitId, k: d.k, label: d.label, mult: d.mult });
                }
                return r;
            };
        }

        const _origUseRosterItem = useRosterItemButton;
        useRosterItemButton = function(unitId, itemKey) {
            if (!_isOnline() || state._remoteAction) return _origUseRosterItem(unitId, itemKey);
            if (state.activePlayer !== _myPlayer()) return;
            if (_isGuest()) {
                _emit('game-action', {
                    type: 'useRosterItem',
                    unitId,
                    itemKey
                });
                return;
            }
            _origUseRosterItem(unitId, itemKey);
            if (window._broadcastState) window._broadcastState();
        };

        /* ── Engine-mutator relay (the "guest actions do nothing" fix) ──────
           The HUD quick-action menu, the attack/spell target submenu, tile
           actions (Chop Tree / Smash Terrain), the More menu (Channel, Enter
           Building) and drag-moves call the engine mutators (doAttack /
           doSpell / doMove / …) DIRECTLY instead of going through clickTile.
           Offline that's fine; online the GUEST was running them on its own
           NON-authoritative copy of the match — the attack played out locally
           (complete with Press-Turn "+1 AP" popups) while the HOST never saw
           it, and the next state sync rolled everything back. Net effect the
           user sees: seemingly unlimited actions and enemy HP that never
           drops. Route them exactly like clickTile: the guest emits a
           semantic game-action, the host replays it authoritatively, state
           syncs back. Host-side direct calls stay local + broadcast.
           NOTE: these reassign the top-level function bindings, so engine-
           INTERNAL calls also resolve to the wrappers — the state._remoteAction
           pass-through keeps host replays running the originals. */
        function _guestOwnsAction(unit) {
            return !_recoveryBlocked() && state.phase === 'battle' && !window._ewDecided(state)
                && unit && !unit.dead && unit.player === _myPlayer()
                && state.activePlayer === _myPlayer()
                && !(_isGuest() && state._remoteBusyId != null && state._remoteBusyId === unit.id);   // its last order is still being paid on the host
        }

        /* ── Latency-hiding cosmetic feedback (guest) ───────────────────────
           A guest action is only a network emit — the authoritative result
           plays back 0.5–2s later when the host replays it and syncs. That
           gap reads as "my click did nothing". Fire the cheap local
           cosmetics IMMEDIATELY on the emit: attack lunge + swoosh, cast
           pose + cast sound, footstep + a destination hologram for moves.
           Purely visual — no state mutation, damage numbers still arrive
           only with the authoritative result, and the move ghost is cleared
           by the next state-sync. */
        /* ONE SOUND A BLOW (performance plan job 07): the host relays the swing, the launch and the hit as they happen. The guest
           also played one of its own at the order, so it heard its cast twice, and a spell's HIT sound before anything had flown.
           The order now answers with the button's sound; the blow is heard once, with the blow. */
        function _orderSfx(old) { return window.EW_NET_OLD_SFX ? old : 'uiConfirm'; }
        function _guestActionFeedback(kind, unit, x, y) {
            try {
                if (!unit || unit.dead) return;
                if (kind === 'attack') {
                    if (typeof triggerAttackAnim === 'function') triggerAttackAnim(unit, x, y);
                    playSfx(_orderSfx('basicAttack'));
                } else if (kind === 'spell') {
                    var sp = null;
                    if (state.selectedTool && unit.spells) {
                        sp = unit.spells.find(function(s) { return s && s.name === state.selectedTool; }) || null;
                    }
                    if (window.EW_NET_OLD_SFX && typeof triggerCastAnim === 'function') triggerCastAnim(unit, sp);   // the body cast at the order and again with the spell
                    var _support = sp && /heal|buff|cleanse|shield|protect/i.test(String(sp.kind || sp.type || ''));
                    playSfx(_orderSfx(_support ? 'buff' : 'spellDamage'));
                } else if (kind === 'move' || kind === 'jump') {
                    playSfx('moveStep');
                    if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.showGhostUnit) {
                        var tint = unit.player === 1 ? 0x4da3ff : 0xff5a5a;
                        ThreeRenderer.showGhostUnit(unit, x, y, undefined, { tag: 'netPending', color: tint, opacity: 0.75 });
                    }
                } else if (kind === 'item') {
                    playSfx(_orderSfx('itemThrow'));
                }
            } catch (e) { /* cosmetics must never break the emit */ }
        }

        /* THE ACTION UNDER WAY (2026-12-28, PROTECT THE TURN, performance plan job 04). An attack or a damaging spell pays
           its AP at the IMPACT, 0.5-3 s after it was accepted. The host's own screen locks its menu meanwhile
           (state._actionExecuting), but a second order from the guest was still accepted in that gap, since the unit had its
           AP: two blows for one AP. The host now remembers the guest unit's order until it is paid (AP spent) or over, and
           turns a second one away; nothing is spent and the guest is told (relay 'act-refused'). state._remoteBusyId rides
           the snapshot, so the guest's menu stays shut exactly as long as the host's would. Simul plans are not touched. */
        let _remoteBusy = null;   // host only: { unitId, spends, ap, act, until }
        let _remoteBusyTimer = null;
        function _remoteSpends(unit) {
            return (typeof window._ewApSpends === 'function') ? window._ewApSpends(unit.id) : 0;
        }
        function _remoteBusyClear() {
            _remoteBusy = null;
            if (_remoteBusyTimer) { clearInterval(_remoteBusyTimer); _remoteBusyTimer = null; }
            if (state._remoteBusyId != null) {
                state._remoteBusyId = null;
                if (window._broadcastState) window._broadcastState();
            }
        }
        /* is an order of the guest's still unpaid? */
        function _remoteBusyNow() {
            const b = _remoteBusy;
            if (!b) return false;
            const u = state.units.find(q => q.id === b.unitId);
            const act = state.shotClock ? state.shotClock.activationId : null;
            if (!u || u.dead || state.phase !== 'battle' || state.winner || act !== b.act || Date.now() > b.until
                || (u.ap || 0) !== b.ap || _remoteSpends(u) !== b.spends) {
                _remoteBusyClear();
                return false;
            }
            return true;
        }
        /* run a guest unit's order on the host and hold it as under way when its AP is still to be paid */
        function _runRemoteOrder(orig, args) {
            const unit = args[0];
            const watch = _isHost() && state.phase === 'battle' && unit && unit.id != null && unit.player === 2
                && !(typeof window._isSimulMode === 'function' && window._isSimulMode()) && !window.EW_NET_OLD_ORDERS;
            if (!watch) return orig.apply(null, args);
            const spends = _remoteSpends(unit), ap = unit.ap || 0;
            const r = orig.apply(null, args);
            if (typeof r === 'number' && r > 0 && !unit.dead && (unit.ap || 0) === ap && _remoteSpends(unit) === spends) {
                _remoteBusy = { unitId: unit.id, spends: spends, ap: ap, act: state.shotClock ? state.shotClock.activationId : null, until: Date.now() + r + 600 };
                state._remoteBusyId = unit.id;
                if (!_remoteBusyTimer) _remoteBusyTimer = setInterval(_remoteBusyNow, 60);
            }
            return r;
        }
        function _refuseRemote(why, unitId) {
            _emit('relay', { type: 'act-refused', why: why, unitId: unitId || null });
        }

        function _hostRunAndSync(orig, args) {
            if (_recoveryBlocked()) return 0;
            const r = _runRemoteOrder(orig, args);
            if (window._broadcastState) window._broadcastState();
            return r;
        }

        const _origDoAttack = doAttack;
        doAttack = function(unit, x, y, z) {
            if (state._remoteAction) return _runRemoteOrder(_origDoAttack, [unit, x, y, z]);   // (first: while a remote order runs, _isOnline() reads false)
            if (!_isOnline()) return _origDoAttack(unit, x, y, z);
            if (_isHost()) return _hostRunAndSync(_origDoAttack, [unit, x, y, z]);
            if (!_guestOwnsAction(unit)) return 0;
            _guestActionFeedback('attack', unit, x, y);
            if (typeof window._ewMenuAtkPending === 'function') window._ewMenuAtkPending(unit, x, y, z);
            _emit('game-action', { type: 'engine', fn: 'doAttack', unitId: unit.id, x: x, y: y, z: z });
            return 1200; /* nominal delay — the real visuals arrive via host relays */
        };

        const _origDoSpell = doSpell;
        doSpell = function(unit, x, y, z) {
            if (state._remoteAction) return _runRemoteOrder(_origDoSpell, [unit, x, y, z]);   // (first: while a remote order runs, _isOnline() reads false)
            if (!_isOnline()) return _origDoSpell(unit, x, y, z);
            if (_isHost()) return _hostRunAndSync(_origDoSpell, [unit, x, y, z]);
            if (!_guestOwnsAction(unit)) return 0;
            /* Two-click casts (CHAMP_REWORK Phase 5 wave B — link / transfer):
               the FIRST pick is pure local UI (nothing is spent) — run the
               engine's pick branch here so the guest gets the prompt and the
               drum flips to the second team; only the second click travels,
               carrying the first pick's id as partnerId for the host. */
            var _tcSpell = null, _tcPick = null, _tcDoorPick = null;
            try {
                _tcSpell = ((unit.spells || []).find(function(s) { return s && s.name === state.selectedTool; })
                    || (unit._raceAbilities || []).find(function(s) { return s && s.name === state.selectedTool; })) || null;
                if (_tcSpell && typeof _kindMeta === 'function' && _kindMeta(_tcSpell).twoClick) {
                    _tcPick = (typeof _twoClickPick === 'function') ? _twoClickPick(_tcSpell) : null;
                    var _tcClicked = (typeof unitAt === 'function') ? (unitAt(x, y, z) || unitAt(x, y)) : null;
                    if (!_tcPick || (_tcClicked && _tcClicked.id === _tcPick.id)) return _origDoSpell(unit, x, y, z);
                }
                /* THE SPELL AUDIT Batch D — THE TOSS (Horn Toss, throwAnyDirection): the victim pick is local UI (the
                   engine only files state._spellPick1); the DIRECTION click travels with the victim as partnerId and
                   the host seats it as its own pick. */
                if (_tcSpell && _tcSpell.throwAnyDirection && _tcSpell.kind === 'displacement') {
                    _tcPick = (typeof _twoClickPick === 'function') ? _twoClickPick(_tcSpell) : null;
                    if (!_tcPick) return _origDoSpell(unit, x, y, z);
                }
                /* 🚪 THE STANDING DOORS (the door wheel, DOOR_GUN_PLAN §3.2): a lane door's TILE pick is local UI — the
                   engine's pick branch runs here (it only files state._spellPick1, nothing is spent); the FACING click
                   travels with the tile as pickX / pickY and the host seats it as its own first pick. A radius door
                   (Archers) is one click and travels as it is. */
                if (_tcSpell && _tcSpell.kind === 'doorDeploy' && typeof doorGunNeedsFacing === 'function' && doorGunNeedsFacing(_tcSpell)) {
                    var _gdPk = (typeof _gunDoorPick === 'function') ? _gunDoorPick(_tcSpell) : null;
                    if (!_gdPk) return _origDoSpell(unit, x, y, z);
                    _tcDoorPick = { x: _gdPk.x, y: _gdPk.y };
                }
                /* THE SPELL AUDIT Batch D: Twin Doors (deployPair + pairPicks) — the first mouth is a local tile pick
                   (the engine's pick branch files state._spellPick1, nothing spent); the second click travels with it
                   as pickX / pickY and the host seats it as its own first pick. */
                if (_tcSpell && _tcSpell.kind === 'deployPair' && _tcSpell.pairPicks) {
                    var _tdPk = (typeof _gunDoorPick === 'function') ? _gunDoorPick(_tcSpell) : null;
                    if (!_tdPk || (_tdPk.x === x && _tdPk.y === y)) return _origDoSpell(unit, x, y, z);
                    _tcDoorPick = { x: _tdPk.x, y: _tdPk.y };
                }
                /* 🚪 Knock Knock (DOOR_RACE_DESIGN, 2026-09-14): the door kind's
                   TILE pick is local UI like a two-click's first pick — a click
                   that is not a toggle (no door there) and has no pick yet runs
                   the engine's pick branch here; the second tile travels with
                   pickX / pickY and the host seats it as state._spellPick1. */
                if (_tcSpell && _tcSpell.kind === 'door') {
                    /* ONE CLICK since 2026-09-19: the host places BOTH doors
                       (the near one beside the agent) or toggles the clicked
                       one — nothing is picked guest-side any more, so the
                       click always travels. pickX / pickY stay null. */
                    _tcDoorPick = null;
                }
            } catch (e) { _tcPick = null; }
            /* THE GUEST HELD PICK (PvP playtest 2026-11-09 B1: the guest's To the Moon grabbed, then no landing squares,
               "NO MP" on the re-arm, only END TURN got out). A sky throw's GRAB (To the Moon, Abduction Beam, Dragon
               Toss, Infernal Hurl) and Teleport's UNIT pick are engine steps the host runs: they file the held body
               (unit._skyThrowGrab + state._skyThrowHighlight / state._teleportingUnitId) and the spell stays armed for
               the second click. That arming is UI the host set on ITS state, so the guest went to the root menu and
               its next board click was nobody's pick. The guest keeps the spell armed instead, and re-arms it once
               the held pick arrives by state-sync (_guestArmHeldPick). */
            var _heldPickStep = _guestHeldPickStep(unit, _tcSpell, x, y);
            _guestActionFeedback('spell', unit, x, y);
            _emit('game-action', { type: 'engine', fn: 'doSpell', unitId: unit.id, x: x, y: y, z: z, tool: state.selectedTool,
                partnerId: _tcPick ? _tcPick.id : null,
                pickX: _tcDoorPick ? _tcDoorPick.x : null, pickY: _tcDoorPick ? _tcDoorPick.y : null,
                /* Tune Frequency (mondo 10-29, C1): the frequency the guest picked in the Tune sub-menu */
                tuneTo: (state._tunePick != null) ? state._tunePick : null,
                /* 🎛 THE MUSIC PRODUCER (2026-11-24): the guest's picker choice (a track, a tempo, a chord, a melody style) */
                bpPick: (state._bpPick != null) ? state._bpPick : null });
            state._tunePick = null;
            state._bpPick = null;
            if (_tcPick || _tcDoorPick) state._spellPick1 = null;
            if (_heldPickStep) {
                /* THE GUEST HELD PICK: nothing resolved yet: the spell stays armed (the board is the drum) */
                window._ewGuestHeldPick = (_heldPickStep === 'tpCancel') ? null
                    : { unitId: unit.id, tool: _tcSpell.name, kind: _heldPickStep, t: Date.now() };
                _guestHoldSpellArmed(_tcSpell.name);
                return 0;
            }
            window._ewGuestHeldPick = null;
            /* the host's finishAction resets ITS menu; the guest's menu is local UI, so a relayed cast or placement
               lands the guest on the root action menu too (mondo 2026-10-08: no staying in place-prism mode) */
            _guestMenuToRoot();
            return 1200;
        };

        /* THE GUEST HELD PICK: is this click a pick step the host's engine only files (the spell stays armed)?
           'sky' = a sky throw's grab, 'tp' = Teleport's unit pick, 'tpCancel' = clicking the picked unit again. */
        function _guestHeldPickStep(unit, spell, x, y) {
            try {
                if (!unit || !spell) return null;
                if (spell.kind === 'skyThrow' && !unit._skyThrowGrab) return 'sky';
                if (spell.kind === 'teleport' && spell.teleportAnyUnit) {
                    if (state._teleportingUnitId == null) return 'tp';
                    /* clicking the held unit again un-picks it (the engine's cancel): the spell stays armed */
                    var held = (state.units || []).find(function(u) { return u && u.id === state._teleportingUnitId; });
                    if (held && held.x === x && held.y === y) return 'tpCancel';
                }
            } catch (e) {}
            return null;
        }
        /* THE GUEST HELD PICK: the guest's spell stays armed for its second click (the landing / destination), the
           way the host's engine leaves its own: spell mode, the board as the drum, no target list. */
        function _guestHoldSpellArmed(toolName) {
            state.actionMode = 'spell';
            state.actionMenuView = 'spells';
            state.selectedTool = toolName;
            state.pendingTarget = null;
            state._spellCycleTargets = [];
            state._spellCycleIndex = 0;
            state._tileActionTarget = null;
            state._enemyActionTargetId = null;
            if (window._ewHlCache) { window._ewHlCache = { key: '', map: new Map(), zMap: new Map() }; }
            try { if (typeof markDirty === 'function') markDirty('board', 'hud', 'selectedUnit'); } catch (e) {}
            try { renderBattleSelectionUI({ includeBoard: false }); } catch (e) {}
            if (typeof scheduleBoardRender === 'function') scheduleBoardRender();
        }
        /* Called after each state-sync on the guest: once the host's snapshot carries the held pick the guest asked for
           (the grabbed body, the picked unit), the spell is armed again for the second click, whatever churn of menus
           happened in between. A pick the host refused (out of reach, no MP) just expires. */
        function _guestArmHeldPick() {
            var hp = window._ewGuestHeldPick;
            if (!hp) return;
            var st = window._gameState;
            if (!st || st.phase !== 'battle' || st.winner || st.activePlayer !== _myPlayer()) { window._ewGuestHeldPick = null; return; }
            var u = (st.units || []).find(function(v) { return v && v.id === hp.unitId && !v.dead; });
            if (!u || st._blitzActiveUnitId !== u.id) { window._ewGuestHeldPick = null; return; }
            var held = hp.kind === 'sky'
                ? !!(u._skyThrowGrab && st._skyThrowHighlight && (st._skyThrowHighlight.casterId == null || st._skyThrowHighlight.casterId === u.id))
                : st._teleportingUnitId != null;
            if (!held) {
                if (Date.now() - hp.t > 5000) window._ewGuestHeldPick = null;
                return;
            }
            window._ewGuestHeldPick = null;
            st.selectedUnitId = u.id;
            _guestHoldSpellArmed(hp.tool);
        }
        window._guestArmHeldPick = _guestArmHeldPick;

        /* A guest's move / jump is relayed, so the engine's own "back to the
           root menu" (finishMoveAt / the jump landing) only runs on the host.
           The quick-menu "Move here" path arms move mode first, so without
           this the guest was left in move mode and the next click moved
           again (2026-10-07). actionMode & co are guest-local UI keys. */
        function _guestMenuToRoot() {
            state.actionMode = null;
            state.actionMenuView = 'root';
            state.selectedTool = null;
            state.pendingTarget = null;
            state._tileActionTarget = null;
            state._enemyActionTargetId = null;
            try { renderBattleSelectionUI({ includeBoard: false }); } catch (e) {}
            if (typeof scheduleBoardRender === 'function') scheduleBoardRender();
        }

        const _origDoMove = doMove;
        doMove = function(unit, x, y, z) {
            if (!_isOnline() || state._remoteAction) return _origDoMove(unit, x, y, z);
            if (_isHost()) return _hostRunAndSync(_origDoMove, [unit, x, y, z]);
            if (!_guestOwnsAction(unit)) return false;
            _guestActionFeedback('move', unit, x, y);
            _emit('game-action', { type: 'engine', fn: 'doMove', unitId: unit.id, x: x, y: y, z: z });
            _guestMenuToRoot();
            return true;
        };

        const _origDoJump = doJump;
        doJump = function(unit, x, y, z) {
            if (!_isOnline() || state._remoteAction) return _origDoJump(unit, x, y, z);
            if (_isHost()) return _hostRunAndSync(_origDoJump, [unit, x, y, z]);
            if (!_guestOwnsAction(unit)) return false;
            _guestActionFeedback('jump', unit, x, y);
            _emit('game-action', { type: 'engine', fn: 'doJump', unitId: unit.id, x: x, y: y, z: z });
            _guestMenuToRoot();
            return true;
        };

        /* 🧗 Climb (battle.js doClimb): the guest emits the whole call; the host runs it — the walk to the foot too, when
           the pick needs one — and the hang (unit._climb + the climbing status) rides state-sync back. */
        const _origDoClimb = (typeof doClimb === 'function') ? doClimb : null;
        if (_origDoClimb) {
            doClimb = function(unit, x, y, z) {
                if (!_isOnline() || state._remoteAction) return _origDoClimb(unit, x, y, z);
                if (_isHost()) return _hostRunAndSync(_origDoClimb, [unit, x, y, z]);
                if (!_guestOwnsAction(unit)) return false;
                _guestActionFeedback('jump', unit, x, y);
                _emit('game-action', { type: 'engine', fn: 'doClimb', unitId: unit.id, x: x, y: y, z: z });
                _guestMenuToRoot();
                return true;
            };
        }

        /* Take Off / Land (More menu + Move-Towards unblock). Never relayed
           before: a guest's takeoff ran on its own non-authoritative copy,
           the host never saw it, and the next state-sync slammed the flyer
           back to the ground (with the AP gone client-side until the sync).
           doMove's internal takeoff path is covered by the doMove relay; this
           covers the standalone altitude verbs. */
        const _origDoAltitudeChange = (typeof doAltitudeChange === 'function') ? doAltitudeChange : null;
        if (_origDoAltitudeChange) {
            doAltitudeChange = function(unit, mode) {
                if (!_isOnline() || state._remoteAction) return _origDoAltitudeChange(unit, mode);
                if (_isHost()) return _hostRunAndSync(_origDoAltitudeChange, [unit, mode]);
                if (!_guestOwnsAction(unit)) return 0;
                playSfx(mode === 'ascend' ? 'buff' : 'moveStep');
                _emit('game-action', { type: 'engine', fn: 'doAltitudeChange', unitId: unit.id, mode: mode });
                return 500; /* nominal delay — the authoritative result arrives via state-sync */
            };
        }

        /* Raise/Lower the ground underfoot (quick-menu height-approach rows +
           the build kit). Same hole as the altitude verbs: un-relayed, a
           guest's reshape edited only its local terrain copy and the next
           state-sync erased it. */
        const _origDoReshape = (typeof doReshape === 'function') ? doReshape : null;
        if (_origDoReshape) {
            doReshape = function(unit, mode) {
                if (!_isOnline() || state._remoteAction) return _origDoReshape(unit, mode);
                if (_isHost()) return _hostRunAndSync(_origDoReshape, [unit, mode]);
                if (!_guestOwnsAction(unit)) return 0;
                playSfx('physicalAbility');
                _emit('game-action', { type: 'engine', fn: 'doReshape', unitId: unit.id, mode: mode });
                return 500; /* nominal delay — the authoritative result arrives via state-sync */
            };
        }

        const _origDoItem = doItem;
        doItem = function(unit, x, y, z) {
            if (state._remoteAction) return _runRemoteOrder(_origDoItem, [unit, x, y, z]);   // (first: while a remote order runs, _isOnline() reads false)
            if (!_isOnline()) return _origDoItem(unit, x, y, z);
            if (_isHost()) return _hostRunAndSync(_origDoItem, [unit, x, y, z]);
            if (!_guestOwnsAction(unit)) return;
            _guestActionFeedback('item', unit, x, y);
            /* THE BANE FORECAST: the host runs the throw — drop the guest's own bane preview and hold it off meanwhile */
            if (typeof ITEM_RULES !== 'undefined' && ITEM_RULES[state.selectedTool] && ITEM_RULES[state.selectedTool].baneType) {
                window._ewBaneThrowUntil = (typeof performance !== 'undefined' ? performance.now() : 0) + 3000;
                if (typeof clearAoePreview === 'function') clearAoePreview();
            }
            _emit('game-action', { type: 'engine', fn: 'doItem', unitId: unit.id, x: x, y: y, z: z, tool: state.selectedTool });
            _guestMenuToRoot();   // the guest lands on the root verbs too (the Scanner calls doItem straight from the list)
            /* THE PLAY-OUT HOLD: the Horologe stays down until the host's own hold for this item lands (playout-hold relay) */
            if (typeof window._ewHoldPlayout === 'function') window._ewHoldPlayout(700);
        };

        /* Panacea (1 AP since 2026-10-17): un-relayed, a guest's cure ran on its own copy and the next state-sync undid
           it (status back, AP back). The host runs it like doItem. */
        const _origUsePanacea = (typeof usePanacea === 'function') ? usePanacea : null;
        if (_origUsePanacea) {
            usePanacea = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origUsePanacea(unit);
                if (_isHost()) return _hostRunAndSync(_origUsePanacea, [unit]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'usePanacea', unitId: unit.id });
                _guestMenuToRoot();
            };
        }

        const _origDoComboAttack = doComboAttack;
        doComboAttack = function(initiator, partner, targetX, targetY, targetZ) {
            if (state._remoteAction) return _runRemoteOrder(_origDoComboAttack, [initiator, partner, targetX, targetY, targetZ]);   // (first: while a remote order runs, _isOnline() reads false)
            if (!_isOnline()) return _origDoComboAttack(initiator, partner, targetX, targetY, targetZ);
            if (_isHost()) return _hostRunAndSync(_origDoComboAttack, [initiator, partner, targetX, targetY, targetZ]);
            if (!_guestOwnsAction(initiator)) return;
            _guestActionFeedback('attack', initiator, targetX, targetY);
            _emit('game-action', { type: 'engine', fn: 'doComboAttack', unitId: initiator.id, partnerId: partner ? partner.id : null, x: targetX, y: targetY, z: targetZ });
        };

        const _origDoBuildAction = (typeof doBuildAction === 'function') ? doBuildAction : null;
        if (_origDoBuildAction) {
            doBuildAction = function(unit, x, y, tool) {
                if (!_isOnline() || state._remoteAction) return _origDoBuildAction(unit, x, y, tool);
                if (_isHost()) return _hostRunAndSync(_origDoBuildAction, [unit, x, y, tool]);
                if (!_guestOwnsAction(unit)) return 0;
                _guestActionFeedback('attack', unit, x, y);   // work swing + thunk
                _emit('game-action', { type: 'engine', fn: 'doBuildAction', unitId: unit.id, x: x, y: y, tool: tool || state._buildTool || 'dig' });
                return 600;
            };
        }

        const _origDoEntropyStrike = (typeof doEntropyStrike === 'function') ? doEntropyStrike : null;
        if (_origDoEntropyStrike) {
            /* strikeType (2026-09-07): the apocalypse the player picked in the
               HUD rides the engine action so the HOST resolves the same type
               the guest chose (a missing type → the engine's best-matchup
               default, never a mismatch). */
            doEntropyStrike = function(unit, strikeType) {
                if (state._remoteAction) return _runRemoteOrder(_origDoEntropyStrike, [unit, strikeType]);   // (first: while a remote order runs, _isOnline() reads false)
                if (!_isOnline()) return _origDoEntropyStrike(unit, strikeType);
                if (_isHost()) return _hostRunAndSync(_origDoEntropyStrike, [unit, strikeType]);
                if (!_guestOwnsAction(unit)) return 0;
                _emit('game-action', { type: 'engine', fn: 'doEntropyStrike', unitId: unit.id, strikeType: strikeType || null });
                return 1200;
            };
            window.doEntropyStrike = doEntropyStrike;
        }

        /* ☠ THE FINISHER (2026-09-19): the gauge's other verb rides the same
           engine game-action shape as the strike — the victim's id, resolved
           by the HOST against its own board (a stale id → the engine's best
           victim, never a mismatch). */
        const _origDoFinisher = (typeof doFinisher === 'function') ? doFinisher : null;
        if (_origDoFinisher) {
            doFinisher = function(unit, targetId) {
                if (state._remoteAction) return _runRemoteOrder(_origDoFinisher, [unit, targetId]);   // (first: while a remote order runs, _isOnline() reads false)
                if (!_isOnline()) return _origDoFinisher(unit, targetId);
                if (_isHost()) return _hostRunAndSync(_origDoFinisher, [unit, targetId]);
                if (!_guestOwnsAction(unit)) return 0;
                _emit('game-action', { type: 'engine', fn: 'doFinisher', unitId: unit.id, targetId: targetId != null ? targetId : null });
                return 1200;
            };
            window.doFinisher = doFinisher;
        }

        const _origChannelNexus = (typeof channelNexus === 'function') ? channelNexus : null;
        if (_origChannelNexus) {
            channelNexus = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origChannelNexus(unit);
                if (_isHost()) return _hostRunAndSync(_origChannelNexus, [unit]);
                if (!_guestOwnsAction(unit)) return false;
                _emit('game-action', { type: 'engine', fn: 'channelNexus', unitId: unit.id });
                return true;
            };
        }

        /* ⇄ THE BENCH (2026-09-14): Gauntlet's switch and the reserves
           match's seat pick were host-only — a guest clicking SWITCH ran
           doSwitch locally and the next state-sync rolled it back. Three
           wrappers, one `bench` game-action (not `engine`: a seat pick or a
           Gauntlet deploy names a DEAD seat during anyone's turn, so the
           engine case's "living unit of the active player" gate would drop
           it). The host validates the seat by the SENDER, never the payload. */
        const _origDoSwitch = (typeof doSwitch === 'function') ? doSwitch : null;
        if (_origDoSwitch) {
            doSwitch = function(unit, incomingId) {
                if (!_isOnline() || state._remoteAction) return _origDoSwitch(unit, incomingId);
                if (_isHost()) return _hostRunAndSync(_origDoSwitch, [unit, incomingId]);
                if (!_guestOwnsAction(unit)) return false;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'bench', fn: 'doSwitch', unitId: unit.id, incomingId: incomingId || null });
                return true;
            };
            window.doSwitch = doSwitch;
        }
        const _origBenchDeploy = (typeof _gauntletDeployReserve === 'function') ? _gauntletDeployReserve : null;
        if (_origBenchDeploy) {
            _gauntletDeployReserve = function(player, unitId, slot, resume) {
                if (!_isOnline() || state._remoteAction) return _origBenchDeploy(player, unitId, slot, resume);
                if (_isHost()) return _hostRunAndSync(_origBenchDeploy, [player, unitId, slot, resume]);
                if (player !== _myPlayer() || _recoveryBlocked()) return false;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'bench', fn: 'deploy', unitId: unitId || null });
                return true;
            };
            window._gauntletDeployReserve = _gauntletDeployReserve;
        }
        const _origSeatPick = (typeof _reserveSeatPick === 'function') ? _reserveSeatPick : null;
        if (_origSeatPick) {
            _reserveSeatPick = function(player, reserveId, slot, resume) {
                if (!_isOnline() || state._remoteAction) return _origSeatPick(player, reserveId, slot, resume);
                if (_isHost()) return _hostRunAndSync(_origSeatPick, [player, reserveId, slot, resume]);
                if (player !== _myPlayer() || _recoveryBlocked()) return false;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'bench', fn: 'seat', unitId: reserveId || null });
                return true;
            };
            window._reserveSeatPick = _reserveSeatPick;
        }

        /* Guard (More-menu stance, ui.js doGuard) mutates AP + status +
           the Overwatch arm — a guest running it locally desyncs on the
           next state-sync (the classic "my Guard did nothing" rollback).
           Route it like every other engine mutator. */
        const _origDoGuard = (typeof doGuard === 'function') ? doGuard : null;
        if (_origDoGuard) {
            doGuard = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origDoGuard(unit);
                if (_isHost()) return _hostRunAndSync(_origDoGuard, [unit]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');   // click feedback; the stance arrives with the sync
                _emit('game-action', { type: 'engine', fn: 'doGuard', unitId: unit.id });
            };
            window.doGuard = doGuard;
        }

        /* 🧊 TURN THE CUBE BY HAND (battle.js doCubeTurn, mondo 11-17): engine state (every square of a ring moves, the
           fighters on it too), so the guest asks the host like Guard; the swing reaches the guest with the state. */
        const _origDoCubeTurn = (typeof doCubeTurn === 'function') ? doCubeTurn : null;
        if (_origDoCubeTurn) {
            doCubeTurn = function(unit, dir) {
                if (!_isOnline() || state._remoteAction) return _origDoCubeTurn(unit, dir);
                if (_isHost()) return _hostRunAndSync(_origDoCubeTurn, [unit, dir]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'doCubeTurn', unitId: unit.id, dir: dir });
            };
            window.doCubeTurn = doCubeTurn;
        }

        /* 👁 RETURN TO BODY (battle.js doAstralReturn): engine state (a status off, a unit removed, a position), so the
           guest asks the host like Guard. */
        const _origDoAstralReturn = (typeof doAstralReturn === 'function') ? doAstralReturn : null;
        if (_origDoAstralReturn) {
            doAstralReturn = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origDoAstralReturn(unit);
                if (_isHost()) return _hostRunAndSync(_origDoAstralReturn, [unit]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'doAstralReturn', unitId: unit.id });
            };
            window.doAstralReturn = doAstralReturn;
        }

        /* THE LANDING PICK (battle.js cancelSkyThrowGrab): backing out of a sky throw's landing pick drops the held
           body and refunds the grab's MP — engine state, so the guest drops its own copy at once (the back-out must
           answer now) and the host does the same and syncs it. */
        const _origCancelSkyThrowGrab = (typeof cancelSkyThrowGrab === 'function') ? cancelSkyThrowGrab : null;
        if (_origCancelSkyThrowGrab) {
            cancelSkyThrowGrab = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origCancelSkyThrowGrab(unit);
                if (_isHost()) return _hostRunAndSync(_origCancelSkyThrowGrab, [unit]);
                if (!_guestOwnsAction(unit)) return false;
                window._ewGuestHeldPick = null;   // THE GUEST HELD PICK: backed out, nothing to wait for
                _origCancelSkyThrowGrab(unit);
                _emit('game-action', { type: 'engine', fn: 'cancelSkyThrowGrab', unitId: unit.id });
                return true;
            };
            window.cancelSkyThrowGrab = cancelSkyThrowGrab;
        }

        /* THE CLICK FACE (battle.js doFaceUnit): picking a unit turns the
           acting unit to it. The guest turns its own copy at once (the click
           must answer now) and the host applies the same facing and syncs it. */
        const _origDoFaceUnit = (typeof doFaceUnit === 'function') ? doFaceUnit : null;
        if (_origDoFaceUnit) {
            doFaceUnit = function(unit, targetId) {
                if (!_isOnline() || state._remoteAction) return _origDoFaceUnit(unit, targetId);
                if (_isHost()) return _hostRunAndSync(_origDoFaceUnit, [unit, targetId]);
                if (!_guestOwnsAction(unit)) return false;
                if (!_origDoFaceUnit(unit, targetId)) return false;   // same facing already: nothing to send
                _emit('game-action', { type: 'engine', fn: 'doFaceUnit', unitId: unit.id, targetId: targetId });
                return true;
            };
            window.doFaceUnit = doFaceUnit;
        }

        /* Inspect / Ward / Detonate — the remaining engine verbs the
           root ladder and the tile quick menu fire directly (they used to
           live in the retired More menu). Same routing as doGuard: the host
           runs-and-syncs, the guest only emits — running them guest-locally
           mutated AP/turn state and rolled back on the next state-sync. */
        const _origDoInspect = (typeof doInspect === 'function') ? doInspect : null;
        if (_origDoInspect) {
            doInspect = function(unit, x, y) {
                if (!_isOnline() || state._remoteAction) return _origDoInspect(unit, x, y);
                if (_isHost()) return _hostRunAndSync(_origDoInspect, [unit, x, y]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'doInspect', unitId: unit.id, x: x, y: y });
            };
            window.doInspect = doInspect;
        }
        const _origDoWard = (typeof doWard === 'function') ? doWard : null;
        if (_origDoWard) {
            doWard = function(unit, x, y) {
                if (!_isOnline() || state._remoteAction) return _origDoWard(unit, x, y);
                if (_isHost()) return _hostRunAndSync(_origDoWard, [unit, x, y]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'doWard', unitId: unit.id, x: x, y: y });
            };
            window.doWard = doWard;
        }
        const _origDoDetonate = (typeof doDetonate === 'function') ? doDetonate : null;
        if (_origDoDetonate) {
            doDetonate = function(unit) {
                if (!_isOnline() || state._remoteAction) return _origDoDetonate(unit);
                if (_isHost()) return _hostRunAndSync(_origDoDetonate, [unit]);
                if (!_guestOwnsAction(unit)) return;
                playSfx('uiConfirm');
                _emit('game-action', { type: 'engine', fn: 'doDetonate', unitId: unit.id });
            };
            window.doDetonate = doDetonate;
        }

        /* Host: rebroadcast at every action COMPLETION. Damage/AP land on
           impact timers ~1-2s after the click that triggered them, long after
           the click-time broadcast went out — this is why the guest saw enemy
           HP "never go down" until the next turn advance. endUnitIfDone runs
           at the tail of every action, making it the perfect sync point. */
        const _origEndUnitIfDone = endUnitIfDone;
        endUnitIfDone = function(unit) {
            const r = _origEndUnitIfDone(unit);
            var _netOnE = window._NET && window._NET.online;
            if ((_netOnE && _isHost() || _ewRecOn()) && state.phase === 'battle' && window._broadcastState) {
                window._broadcastState();
            }
            return r;
        };

        const _origForfeit = forfeitMatch;
        forfeitMatch = function() {
            if (!_isOnline()) return _origForfeit();
            if (_isGuest()) {
                _emit('game-action', {
                    type: 'forfeit',
                    player: _myPlayer()
                });
                return;
            }
            _origForfeit();
            if (window._broadcastState) window._broadcastState();
        };

        /* Post-match "Main Menu" — online teardown. Leaving to the menu ends
           the online session: drop the socket (the server closes the room and
           informs the opponent), clear the NET flags, and restore the local
           controller defaults so ONLINE_RULES.active goes false before the
           base implementation rebuilds the menu. */
        const _origBackToMainMenu = (typeof backToMainMenu === 'function') ? backToMainMenu : null;
        if (_origBackToMainMenu) {
            backToMainMenu = function() {
                /* a page that RELOADED into a rejoin holds an online session with no match on its board (isOnlineMatch
                   is false): its way back to the menu ends that session too (two-seat check 2026-11-10: the host kept
                   NET.online and its dead room after "The host page lost its active match") */
                if (_isOnline() || (window._NET && window._NET.online && window._NET._bootRejoin)) {
                    var N = window._NET;
                    /* leaving on purpose: the server closes a finished room at once instead of holding this seat
                       (server.js THE RESULT HOLD); the packet goes out ahead of the disconnect */
                    try { if (N && N.socket && N.socket.connected) N.socket.emit('leave-room'); } catch (e) {}
                    try { if (window._ewSeatHoldStop) window._ewSeatHoldStop(); } catch (e) {}   // THE SEAT HOLD
                    /* offline BEFORE the socket drops: its 'disconnect' fires at once, and with the session still marked
                       online it wrote "Reconnecting…" on the result bar this page is leaving (end screens 2026-11-10) */
                    var _leavingSock = N && N.socket;
                    if (N) N.online = false;
                    try { if (_leavingSock) _leavingSock.disconnect(); } catch (e) {}
                    try { var _pill = document.getElementById('netStatusIndicator'); if (_pill) _pill.remove(); } catch (e) {}   // the room chip leaves with the room
                    if (N) {
                        N.online = false;
                        N.connected = false;
                        N.role = null;
                        /* The guest's seat number MUST reset with the session —
                           a stale myPlayer=2 made getLocalPlayer()/
                           getViewerPlayer() treat the human as P2 in the next
                           LOCAL match. */
                        N.myPlayer = 1;
                        N.roomCode = null;
                        N.ranked = false;
                        N._wasInMatch = false;
                        N._rematchState = null;
                        N.rejoinToken = null;
                        N._bootRejoin = false;
                        N._hostRestoring = false;
                        N.socket = null;
                    }
                    try { if (typeof window._ewResetOnlineMatchFlags === 'function') window._ewResetOnlineMatchFlags(true); } catch (e) {}   // THE NEXT ROOM
                    try {
                        sessionStorage.removeItem('ew_rejoinToken');
                        sessionStorage.removeItem('ew_rejoinRoom');
                        sessionStorage.removeItem('ew_rejoinRole');
                        sessionStorage.removeItem('ew_hostSave');
                    } catch (e) {}
                    state.controllers = { 1: CTRL.LOCAL, 2: CTRL.AI };
                    /* The guest's party builder wrote builderSelectedPlayer=2
                       (ui.js renderBuilder) — left stale, the next VS-CPU
                       builder writes the human's picks into TEAM 2, i.e. the
                       CPU's side. Local play always builds as P1. */
                    state.builderSelectedPlayer = 1;
                    if (typeof window._ewHideReconnectBanner === 'function') window._ewHideReconnectBanner();
                }
                return _origBackToMainMenu();
            };
        }

        /* Recall action sync */
        window._onlineEmitRecall = function(unitId) {
            if (!_isOnline()) return;
            if (_isGuest()) {
                _emit('game-action', { type: 'recall', unitId: unitId });
            } else {
                if (window._broadcastState) window._broadcastState();
            }
        };

        /* THE DISCONNECT WIN (PvP playtest 2026-11-09 B4): the server forfeits a seat that never came back. This
           used to call showVictoryScreen, which exists nowhere, so the log said "Player 1 wins!" while the board
           stayed up for good. It ends the match the way the pause menu's FORFEIT does: the winner on state, then
           checkWin -> finalizeMatch -> the result screen. On the host the engine owns the match; on a guest whose
           host never came back there is no engine left to send the result, so the guest ends its own mirror. */
        window.triggerOnlineForfeitWin = function(forfeitPlayer, reason) {
            var winner = forfeitPlayer === 1 ? 2 : 1;
            if (!state || state.winner || state._winCondition === 'draw') return;
            if (state.phase !== 'battle') {
                /* still on the loading screen / builder: there is no match to score — the old reload path */
                if (typeof addLog === 'function') addLog('Opponent forfeited (disconnect timeout).');
                setTimeout(function() { window.location.reload(); }, 5000);
                return;
            }
            try { if (typeof clearAiSafetyTimer === 'function') clearAiSafetyTimer(); } catch (e) {}
            state.aiThinking = false;
            state.winner = winner;
            state.matchResult = { winner: winner, reason: 'forfeit' };
            var _ffTimer = reason === 'turn-timer';
            if (typeof _forfeitMark === 'function') _forfeitMark(forfeitPlayer, _ffTimer ? 'timer' : 'disconnect');
            if (typeof addLog === 'function') addLog('Player ' + forfeitPlayer + ' forfeited (' + (_ffTimer ? 'turn timer' : 'disconnect timeout') + '). Player ' + winner + ' wins!');
            if (_isGuest()) state._guestResultShown = true;   // the mirror's own result path must not open it twice
            checkWin();
            if (_isHost() && window._broadcastState) { try { window._broadcastState(); } catch (e) {} }
        };

        /* ── THE ARENAS ONLINE (2026-10-06, mondo: "why is online pvp using the old voxel maps and not the new arena maps?") ──
           An arena is a 12×12 cut of its site's room, but the room is drawn round the board only once its floor plan is surveyed
           (map.js _hqArenaWarm → data.js hqArenaUpgrade). VS CPU waits for that under _msConfirm's gate; online launched 600 ms after
           both locks, so the fight drew the bare baked board with the old Δ's scenery — the old voxel map. Now each seat surveys the
           match's arena as soon as it knows the map, re-reads the map's layout once the room is attached, and the host starts only
           when its own room AND the guest's (relay `arena-ready`) are ready. A seat that never answers (no worker and a failed
           compile) is waited for at most ARENA_WAIT_MS; then the match starts as before. Viewer-local work, nothing on `state`. */
        var ARENA_WAIT_MS = 45000, ARENA_POLL_MS = 4000, ARENA_CAP_MS = 180000;   // silence that gives up / the re-ask / the hard cap
        var _arenaPrep = { id: null, ready: false, gen: 0 };
        /* THE GAME ROOM EDITS (2026-10-18, mondo edits a game room in the editor and its arenas use it — data.js hqRoomEditsBoot):
           each seat builds the arena from its OWN copy of the room, so the host's edit of the match's arena room (or none) rides
           `arena-check`, the guest lays it over its room before it surveys, and `arena-ready` carries the signature of the room
           the guest surveyed — the host counts only a ready on its own room. Viewer-local, nothing on `state`. */
        function _arenaRoomOf(mapId) { try { var a = (typeof window.hqArenaOf === 'function') ? window.hqArenaOf(mapId) : null; return a ? a.room : null; } catch (e) { return null; } }
        /* THE CHESS POSITIONS (2026-11-03, mondo: the Looking-Glass "load one of these 3 actual chess positions at random"): the HOST rolls
           the position once per match (_onlineArenaGo); it rides `arena-check` (`chess`) and the room's signature, so a guest that
           surveyed another position is asked again and stands the host's (data.js hqLgChessSet). Viewer-local, nothing on `state`. */
        function _arenaChessOf(mapId) { var r = _arenaRoomOf(mapId); try { return (r && typeof window.hqLgChessRoom === 'function' && window.hqLgChessRoom(r)) ? window.hqLgChessCur() : null; } catch (e) { return null; } }
        function _arenaRoomSig(mapId) {
            var r = _arenaRoomOf(mapId), sig = '';
            try { sig = (r && typeof window.hqRoomEditSig === 'function') ? window.hqRoomEditSig(r) : ''; } catch (e) { sig = ''; }
            var ch = _arenaChessOf(mapId); if (ch !== null) sig = (sig || '') + '|chess' + ch;
            return sig;
        }
        function _arenaCheckMsg(mapId) {
            var m = { type: 'arena-check', mapId: mapId }, r = _arenaRoomOf(mapId);
            if (r && typeof window.hqRoomEditOf === 'function') { try { m.room = r; m.edit = window.hqRoomEditOf(r) || null; m.sig = _arenaRoomSig(mapId); } catch (e) {} }
            var ch = _arenaChessOf(mapId); if (ch !== null) m.chess = ch;
            return m;
        }
        function _onlineMatchMapId() {
            var NET = window._NET;
            if (!NET) return null;
            return NET.ranked ? (NET.matchMapModeId || null) : ((NET.friendlyConfig && NET.friendlyConfig.mapId) || null);
        }
        function _onlineArenaPrep(mapId) {
            var id = String(mapId || '');
            if (!id) return;
            if (_arenaPrep.id === id) {
                if (_arenaPrep.ready && _isGuest()) _emit('relay', { type: 'arena-ready', mapId: id, sig: _arenaRoomSig(id) });
                return;
            }
            var gen = (_arenaPrep.gen | 0) + 1;
            _arenaPrep = { id: id, ready: false, gen: gen };
            var finish = function() {
                if (_arenaPrep.id !== id || _arenaPrep.gen !== gen || _arenaPrep.ready) return;
                _arenaPrep.ready = true;
                /* applyGameMode read the map's layout before the room was attached — read it again (the room's own layout) */
                try {
                    var a = (typeof window.hqArenaOf === 'function') ? window.hqArenaOf(id) : null;
                    if (!startReady && a && a.ready && typeof activeGameMode !== 'undefined' && activeGameMode === id
                        && !(typeof state !== 'undefined' && state.gameState === GS.BATTLE) && typeof applyGameMode === 'function') applyGameMode(id, true);
                } catch (e) { console.warn('[ARENA] online re-apply failed', id, e); }
                if (_isGuest()) _emit('relay', { type: 'arena-ready', mapId: id, sig: _arenaRoomSig(id) });
                else _tryAutoStartRanked();
            };
            var a0 = (typeof window.hqArenaOf === 'function') ? window.hqArenaOf(id) : null;
            var startReady = !a0 || a0.ready || a0.failed;
            if (startReady) { finish(); return; }
            var p = null;
            try { p = (typeof window._hqArenaWarm === 'function') ? window._hqArenaWarm(id, true) : null; } catch (e) { p = null; }
            if (p) { p.then(finish, finish); return; }
            /* no worker (or the record landed in between): the sync compile, after this frame */
            setTimeout(function() {
                try { if (typeof window.hqArenaUpgrade === 'function') window.hqArenaUpgrade(id, { compile: true }); } catch (e) { console.warn('[ARENA] upgrade failed', id, e); }
                finish();
            }, 30);
        }
        window._ewOnlineArenaPrep = _onlineArenaPrep;
        window._ewOnlineArenaBusy = function (id) { return _arenaPrep.id === String(id || '') && !_arenaPrep.ready; };
        /* the host's launch gate: true = both rooms are ready (or the wait ran out) */
        function _onlineArenaGo(NET) {
            var id = _onlineMatchMapId();
            if (!id || typeof window.hqArenaOf !== 'function' || !window.hqArenaOf(id)) return true;   // not an arena: nothing to survey
            /* THE CHESS POSITIONS: the host rolls the Looking-Glass's position once per match; a new one is surveyed again on both seats */
            if (NET._chessRolledFor !== id) {
                NET._chessRolledFor = id;
                var _chNew = false; try { _chNew = (typeof window.hqLgChessRoll === 'function') && window.hqLgChessRoll(id); } catch (e) { _chNew = false; }
                if (_chNew) { _arenaPrep = { id: null, ready: false, gen: _arenaPrep.gen }; NET._guestArenaReady = null; NET._arenaWaitOver = null; }
            }
            if (NET._arenaWaitOver === id) return true;
            if (_arenaPrep.id !== id) _onlineArenaPrep(id);
            var guestOk = NET._guestArenaReady === id;
            if (_arenaPrep.ready && guestOk) return true;
            if (!guestOk) _emit('relay', _arenaCheckMsg(id));
            /* THE SLOW SEAT (2026-10-07, mondo: friendly rooms "still using the voxel maps"): the biggest rooms take 25-40 s to
               survey on a fast machine (downtown, cyberpunk, stadium), so a slower PC ran past the old flat 45 s wait and the match
               started on the bare baked board. Now the wait only gives up on a seat that stopped answering: the host asks again
               every ARENA_POLL_MS, a guest still surveying answers `arena-busy`, and only ARENA_WAIT_MS of silence (or the hard
               ARENA_CAP_MS) starts the match without the room. */
            if (NET._arenaWaitFor !== id) {
                NET._arenaWaitFor = id;
                NET._arenaWaitT0 = Date.now();
                NET._guestArenaBusyAt = Date.now();
                var tick = function() {
                    if (NET._arenaWaitFor !== id || NET._autoStartFired || NET._arenaWaitOver === id) return;
                    var now = Date.now(), hostBusy = !(_arenaPrep.id === id && _arenaPrep.ready), guestOk = NET._guestArenaReady === id;
                    var guestAlive = guestOk || (now - (NET._guestArenaBusyAt || 0)) < ARENA_WAIT_MS;
                    if ((hostBusy || !guestOk) && guestAlive && now - NET._arenaWaitT0 < ARENA_CAP_MS) {
                        if (!guestOk) _emit('relay', _arenaCheckMsg(id));
                        setTimeout(tick, ARENA_POLL_MS);
                        return;
                    }
                    if (hostBusy || !guestOk) console.warn('[ARENA] online: a seat did not finish surveying the arena in time — starting anyway', id, { hostBusy: hostBusy, guestOk: guestOk });
                    NET._arenaWaitOver = id;
                    _tryAutoStartRanked();
                };
                setTimeout(tick, ARENA_POLL_MS);
            }
            return false;
        }

        /* ── Auto-start helper for ranked matchmaking ──────────────── */
        function _tryAutoStartRanked() {
            var NET = window._NET;
            if (!NET || !(NET.ranked || NET._squad || NET._friendlyStartPending)) return;   // THE SQUAD DESK: a friendly room with squads starts itself too (a host's Start held for the arena too)
            var lock = NET._lockState;
            if (!lock || !lock.host || !lock.guestPartyReceived) return;
            /* Host is the authority — only host calls origStartMatch */
            if (NET.role !== 'host') return;
            /* Guard against double-fire */
            if (NET._autoStartFired) return;
            /* THE ARENAS ONLINE: the arena's room is surveyed on both seats first */
            if (!_onlineArenaGo(NET)) return;
            NET._autoStartFired = true;
            NET._waitingForOpponent = false;

            console.log('[NET] Both players locked in — auto-starting ranked match');
            addLog('Both players ready — starting match!');

            /* Small delay so the "both ready" message renders */
            setTimeout(function() {
                _origStartMatch();
                if (window._broadcastState) window._broadcastState();
                _emit('match-started');
            }, 600);
        }

        const _origStartMatch = startMatch;
        startMatch = function() {
            if (!_isOnline()) return _origStartMatch();

            var NET = window._NET;
            var lock = NET._lockState || { host: false, guest: false, guestPartyReceived: false };

            /* ── RANKED / QUICK-PLAY ── single-click flow ─────────── */
            if (NET.ranked) {
                /* If we already locked in, this is a redundant click — ignore */
                if (NET._waitingForOpponent || NET._autoStartFired) return;
                /* Otherwise, fall through — applyPartyBuild handles the lock */
                return;
            }

            /* ── FRIENDLY ROOM ── keep legacy host-controls-start flow ── */
            if (_isGuest()) {
                if (!lock.guest) {
                    if (window._sendPartyConfig) window._sendPartyConfig();
                    lock.guest = true;
                    _emit('relay', { type: 'guest-locked' });
                    addLog('Your party has been locked in and sent. Waiting for host to start…');
                } else {
                    addLog('Already locked in. Waiting for host to start the match…');
                }
                render();
                return;
            }

            if (!lock.host) {
                addLog('You must Lock In your team first.');
                return;
            }
            if (!lock.guestPartyReceived) {
                addLog('Waiting for Player 2 to lock in their party…');
                return;
            }
            /* THE ARENAS ONLINE: the host's Start waits for the arena's room on both seats like the squad start does */
            if (!NET._autoStartFired) { NET._friendlyStartPending = true; _tryAutoStartRanked(); }
        };

        const _origApplyPartyBuild = applyPartyBuild;
        applyPartyBuild = function(showLog) {
            if (!_isOnline()) return _origApplyPartyBuild(showLog);

            var NET = window._NET;
            var lock = NET._lockState || { host: false, guest: false, guestPartyReceived: false };

            /* Already locked — ignore re-clicks */
            if (NET._waitingForOpponent || NET._autoStartFired) {
                return true;
            }

            var result = _origApplyPartyBuild(showLog);
            if (result === false) return false;

            /* ── RANKED / QUICK-PLAY ── single-click: lock + send + wait ── */
            if (NET.ranked) {
                if (_isGuest()) {
                    lock.guest = true;
                    if (window._sendPartyConfig) window._sendPartyConfig();
                    _emit('relay', { type: 'guest-locked' });
                } else {
                    lock.host = true;
                    _emit('relay', { type: 'host-locked' });
                }
                NET._waitingForOpponent = true;
                addLog('Party locked in. Waiting for opponent…');
                render();
                _tryAutoStartRanked();
                return true;
            }

            /* ── FRIENDLY ROOM ── legacy behavior ── */
            if (_isGuest()) {
                lock.guest = true;
                if (window._sendPartyConfig) window._sendPartyConfig();
                _emit('relay', { type: 'guest-locked' });
                addLog('Your party is locked in and sent to the host.');
            } else {
                lock.host = true;
                /* Tell the guest too — drives the "opponent locked in" state
                   on their SEAL YOUR FATE button (ranked already emits this). */
                _emit('relay', { type: 'host-locked' });
                addLog('Your party is locked in.' + (!lock.guestPartyReceived ? ' Waiting for Player 2 to lock in…' : (NET._squad ? '' : ' Both players ready — click Start Match!')));
                if (NET._squad) _tryAutoStartRanked();
            }
            render();
            return true;
        };

        const _origMaybeAdvanceTurn = maybeAdvanceTurn;
        maybeAdvanceTurn = function() {
            _origMaybeAdvanceTurn();
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && window._broadcastState) window._broadcastState();
        };

        const _origToggleAutoMode = toggleAutoMode;
        toggleAutoMode = function() {
            if (!_isOnline()) return _origToggleAutoMode();
            if (state.phase !== 'battle' || state.winner) return;
            const me = _myPlayer();
            if (_isGuest()) {

                state.autoPlayers[me] = !state.autoPlayers[me];
                addLog(`Player ${me} auto mode ${state.autoPlayers[me] ? 'enabled' : 'disabled'}.`);
                render();
                _emit('game-action', {
                    type: 'toggleAuto',
                    player: me
                });

                return;
            }

            state.autoPlayers[me] = !state.autoPlayers[me];
            addLog(`Player ${me} auto mode ${state.autoPlayers[me] ? 'enabled' : 'disabled'}.`);
            render();
            if (state.autoPlayers[me] && state.activePlayer === me) {
                _origMaybeTriggerComputerTurn();
            }
            if (window._broadcastState) window._broadcastState();
        };

        /* ♟ UNIT TACTICS (battle.js setUnitTactic): the HOST owns unit.tactic — it is what routes a unit's turn to the
           AI, and the AI only ever runs on the host. A guest's pick (any of its own units, on or off its turn) travels as
           a 'setTactic' game-action; the host applies it, takes over or hands back the active turn, and the change comes
           back with the state-sync. */
        if (typeof setUnitTactic === 'function') {
            const _origSetUnitTactic = setUnitTactic;
            setUnitTactic = function(unitId, tactic) {
                if (!_isOnline() || state._remoteAction || _isHost()) return _origSetUnitTactic(unitId, tactic);
                const u = state.units.find(function(x) { return x.id === unitId && (!x.dead || !tactic); });   // a fallen unit may go back to MANUAL
                if (!u || u.player !== _myPlayer() || state.phase !== 'battle' || state.winner) return false;
                if (tactic && typeof unitTacticProblem === 'function' && unitTacticProblem(u, tactic)) return false;
                _emit('game-action', { type: 'setTactic', unitId: unitId, tactic: tactic || null });
                return true;
            };
            window.setUnitTactic = setUnitTactic;
        }

        var _pendingCameraEvents = [];
        const _origPlayOffensiveActionCamera = playOffensiveActionCamera;
        playOffensiveActionCamera = function(sourceUnit, target, opts) {
            var result = _origPlayOffensiveActionCamera(sourceUnit, target, opts);

            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && sourceUnit && target) {
                var camEvt = {
                    type: 'offensive',
                    srcId: sourceUnit.id,
                    tgtId: target.id,
                    srcX: sourceUnit.x,
                    srcY: sourceUnit.y,
                    tgtX: target.x,
                    tgtY: target.y,
                    srcPlayer: sourceUnit.player || null,
                    tgtPlayer: target.player || null
                };

                if (opts) {
                    if (opts.attackName) camEvt.attackName = opts.attackName;
                    if (opts.sourceHold) camEvt.sourceHold = opts.sourceHold;
                    if (opts.targetHold) camEvt.targetHold = opts.targetHold;
                    /* THE DUAL TECH SET PIECES (2026-12-02): a combo's long launch -> hit (the piece's charge) */
                    if (opts.travelMs > 0) camEvt.travelMs = opts.travelMs;
                    /* beat-1 shot variant (ots / lowHero / sky) — without it
                       the guest opened every relayed cast on the default OTS
                       framing while the host got the anime power shot. */
                    if (opts.shotKind) camEvt.shotKind = opts.shotKind;
                    /* SPELL CINEMATICS (SPELL_CINEMATICS.md): the id of the
                       spell this shot belongs to. ONE field carries all 70
                       bespoke sequences plus every family treatment — the
                       guest re-resolves the same sequence locally off the id,
                       so a void stage / grade / side dolly that fires on the
                       host fires on the guest too (RULE #2). */
                    if (opts.spellId) camEvt.spellId = opts.spellId;
                    /* a dual tech's second caster: the combo director
                       (battle.js COMBO_DIRECTOR_SHOTS) frames both */
                    if (opts.comboPartnerId != null) camEvt.comboPartnerId = opts.comboPartnerId;
                    /* beam casts hold beat 1 through the launch (kamehameha
                       rule) — without this the guest cut away before the beam
                       left the caster's hands. */
                    if (opts.holdAfterLaunchMs != null) camEvt.holdAfterLaunchMs = opts.holdAfterLaunchMs;
                    /* Sky strikes: the descent def's own clock (release +
                       fall). The flyover / sky-fall directors and the impact
                       kick key off it — without it the guest's Nuke cut to
                       the bomb follow on the generic travel time. */
                    if (opts.descentCam && (opts.descentCam.telegraphMs != null || opts.descentCam.descentMs != null)) {
                        camEvt.descentCam = { telegraphMs: opts.descentCam.telegraphMs, descentMs: opts.descentCam.descentMs };
                    }
                    /* Basic attacks (and other opted-out actions) must stay
                       tactical on the guest too — dropping these flags made
                       EVERY relayed attack replay as a full cinematic. */
                    if (opts.noActionCam) camEvt.noActionCam = true;
                    if (opts._noCinematic) camEvt._noCinematic = true;
                    /* THE ATTACK HOLD: the guest's own basic attack keeps its
                       menu two-shot (battle.js _menuAttackHold decides per viewer) */
                    if (opts.menuHold) camEvt.menuHold = true;
                    /* Multi-target shots (line skewers, AoE blasts, split
                       beams): without these the guest's beat 2 framed only
                       the first victim while the host got the wide group cut. */
                    if (opts.frameTiles && opts.frameTiles.length) {
                        camEvt.frameTiles = opts.frameTiles.map(function(t) { return { x: t.x, y: t.y }; });
                    }
                    /* THE FRAME GUARD: every unit the host's shot keeps on
                       screen (battle.js writes the list back onto opts) — the
                       guest's camera guards the same bodies. */
                    if (Array.isArray(opts.frameUnitIds) && opts.frameUnitIds.length) {
                        camEvt.frameUnitIds = opts.frameUnitIds.filter(function(id) { return id != null; });
                    }
                    if (opts.extraTargets && opts.extraTargets.length) {
                        camEvt.extraTargetIds = opts.extraTargets
                            .map(function(u) { return u && u.id; })
                            .filter(function(id) { return id != null; });
                    }
                }
                if (state._remoteAction) {

                    _pendingCameraEvents.push(camEvt);
                } else {

                    _emit('relay', {
                        type: 'camera-events',
                        events: [camEvt]
                    });
                }
            }
            return result;
        };

        const _origQueueAnnouncement = queueAnnouncement;
        queueAnnouncement = function(title, subtitle, kind) {
            _origQueueAnnouncement(title, subtitle, kind);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn())) {
                _emit('relay', {
                    type: 'announcement',
                    title: title,
                    subtitle: subtitle,
                    kind: kind
                });
            }
        };

        const _origShowTurnBanner = showTurnBanner;
        showTurnBanner = function(player, roundNum, isNewRound, blitzUnit) {
            _origShowTurnBanner(player, roundNum, isNewRound, blitzUnit);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn())) {
                _emit('relay', {
                    type: 'turn-banner',
                    player: player,
                    roundNum: roundNum,
                    isNewRound: isNewRound,
                    blitzUnitId: blitzUnit ? blitzUnit.id : null
                });
            }
        };

        const _origShowRoundBanner = showRoundBanner;
        showRoundBanner = function(roundNum, onDone) {
            _origShowRoundBanner(roundNum, onDone);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn())) {
                _emit('relay', {
                    type: 'round-banner',
                    roundNum: roundNum
                });
            }
        };
        window.showRoundBanner = showRoundBanner;

        /* THE SKIPPED TURN ON SCREEN (2026-11-06, playtest C7, RULE #2): the host's camera beat on a unit whose turn a freeze /
           stun skipped. Its floating "TURN SKIPPED" is relayed as floating text; the pan is relayed here, and the guest pans
           only to a tile its own fog shows (showTurnSkipCam checks _isTileVisibleToViewer on each screen). */
        if (typeof window.showTurnSkipCam === 'function') {
            const _origShowTurnSkipCam = window.showTurnSkipCam;
            window.showTurnSkipCam = function(unitId) {
                const r = _origShowTurnSkipCam(unitId);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn())) _emit('relay', { type: 'turn-skip', unitId: unitId });
                return r;
            };
        }

        /* THE DETONATION CINEMATIC (2026-09-13, RULE #2). state.js's
           end-of-round detonation loop runs on the HOST only, and its
           multi-cam (battle.js playDetonationCinematic — the F-22 fly-by,
           the bomb follow, the blast reverse) was host-only with it: the
           guest's descent VFX arrived under whatever camera it had. The
           host relays the strike's facts; the guest replays the same
           director locally, gated on its own fog (below). */
        if (typeof window.playDetonationCinematic === 'function') {
            const _origPlayDetonationCinematic = window.playDetonationCinematic;
            window.playDetonationCinematic = function(ds, opts) {
                var r = _origPlayDetonationCinematic(ds, opts);
                var _netOn = window._NET && window._NET.online;
                if (ds && !(opts && opts.relayed) && (_netOn && _isHost() || _ewRecOn())) {
                    _emit('relay', {
                        type: 'det-cine',
                        ds: { x: ds.x, y: ds.y, z: ds.z, aoeRadius: ds.aoeRadius,
                              spellId: ds.spellId, spellName: ds.spellName,
                              spellType: ds.spellType },
                        descentMs: (opts && opts.descentMs) || 0
                    });
                }
                return r;
            };
        }

        /* THE SHOT FOCUS (2026-11-07, RULE #2): the end-of-round dive onto a shot with no cinematic (a marked shot, a
           blast with the Action Cam off, a turret's volley, battle.js playEorShotFocus) ran on the HOST only, so the
           guest's camera never moved for those hits. The host relays the tile; the guest gates on its own fog. */
        if (typeof window.playEorShotFocus === 'function') {
            const _origPlayEorShotFocus = window.playEorShotFocus;
            window.playEorShotFocus = function(x, y, opts) {
                var r = _origPlayEorShotFocus(x, y, opts);
                var _netOn = window._NET && window._NET.online;
                if (!(opts && opts.relayed) && Number.isFinite(x) && Number.isFinite(y)
                    && (_netOn && _isHost() || _ewRecOn())) {
                    _emit('relay', { type: 'eor-shot-focus', x: x, y: y,
                        duration: (opts && Number.isFinite(opts.duration)) ? opts.duration : null });
                }
                return r;
            };
        }

        /* THE TOUR FOR BOTH SEATS (2026-11-09, RULE #2; mondo: "the end of round camera focusing on nothing"). The end of
           round runs on the HOST only, and of its camera only the shot focus above was relayed: the guest's camera sat
           on whatever its last turn left while the status ticks, the field effects and the round's +HP / +MP numbers
           played somewhere else. The host now relays each dive (battle.js eorFocusCamera) and each board read
           (showEndOfRoundOverview, THE FIELD FRAME); the guest gates a dive on its own fog and frames its OWN field
           (the units its screen can see), so nothing a seat cannot see is ever sent a position for. */
        if (typeof window.eorFocusCamera === 'function') {
            const _origEorFocusCamera = window.eorFocusCamera;
            window.eorFocusCamera = function(x, y, opts) {
                var r = _origEorFocusCamera(x, y, opts);
                var _netOn = window._NET && window._NET.online;
                if (!(opts && (opts.relayed || opts._inner)) && Number.isFinite(x) && Number.isFinite(y)   // _inner: the shot focus around it is relayed already (it went out twice)
                    && (_netOn && _isHost() || _ewRecOn())) {
                    _emit('relay', { type: 'eor-focus', x: x, y: y,
                        duration: (opts && Number.isFinite(opts.duration)) ? opts.duration : null });
                }
                return r;
            };
        }
        if (typeof window.showEndOfRoundOverview === 'function') {
            const _origShowEndOfRoundOverview = window.showEndOfRoundOverview;
            window.showEndOfRoundOverview = function(units, opts) {
                var r = _origShowEndOfRoundOverview(units, opts);
                var _netOn = window._NET && window._NET.online;
                if (!(opts && opts.relayed) && (_netOn && _isHost() || _ewRecOn())) {
                    _emit('relay', { type: 'eor-read' });
                }
                return r;
            };
        }

        /* Turn-handoff sweep ("Your Turn" / "Opponent's Turn"). The blitz
           engine only runs on the HOST, so without this relay the guest
           NEVER sees the handoff announcement — one of the biggest "online
           feels broken vs CPU" gaps. The guest recomputes the label from its
           own viewpoint (data.player vs its own player number). */
        const _origShowPlayerTurnAnnounce = showPlayerTurnAnnounce;
        showPlayerTurnAnnounce = function(unit) {
            _origShowPlayerTurnAnnounce(unit);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && unit) {
                _emit('relay', {
                    type: 'player-turn-announce',
                    player: unit.player,
                    unitId: unit.id || null
                });
            }
        };
        window.showPlayerTurnAnnounce = showPlayerTurnAnnounce;

        /* 🎭 Possessed activation beat (battle.js showPossessedActivation,
           CHAMP_REWORK Phase 5 wave B): engine-side (fires from the blitz
           activation on the host), so relay it — the guest sees the same
           dream-void face cam + subtitle when a stolen body acts. */
        if (typeof showPossessedActivation === 'function') {
            const _origShowPossessedActivation = showPossessedActivation;
            showPossessedActivation = function(unit) {
                _origShowPossessedActivation(unit);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && unit) {
                    _emit('relay', { type: 'possessed-activation', unitId: unit.id || null });
                }
            };
            window.showPossessedActivation = showPossessedActivation;
        }

        /* Stealth reveal banner (battle.js checkStealthReveals /
           updateSmokeZoneCloak): engine-side, so online it only ever fires on
           the HOST. Relay it and let the guest re-run the global, which
           recomputes "⚠️ Spotted!" vs "👁️ Hidden Enemy Revealed!" from ITS
           OWN viewer — the guest must feel its cover being blown. */
        if (typeof window.showStealthRevealBanner === 'function') {
            const _origShowStealthRevealBanner = window.showStealthRevealBanner;
            window.showStealthRevealBanner = function(unit) {
                _origShowStealthRevealBanner(unit);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && unit && state.phase === 'battle') {
                    _emit('relay', {
                        type: 'stealth-reveal-banner',
                        unitId: unit.id || null,
                        player: unit.player,
                        name: unit.name || null
                    });
                }
            };
        }

        /* NEXUS REWORK (2026-09-12): every zone beat (tick / contested /
           neutral / capture / lockout / restored) goes through ui.js
           window._nexusFx. The host relays the event; the guest replays it
           with relayed=true, which fires the banner / SFX / shake only —
           the floats and VFX arrive through their own relays (RULE #2). */
        if (typeof window._nexusFx === 'function') {
            const _origNexusFx = window._nexusFx;
            window._nexusFx = function(ev, relayed) {
                _origNexusFx(ev, relayed);
                var _netOn = window._NET && window._NET.online;
                if (!relayed && (_netOn && _isHost() || _ewRecOn()) && ev && state.phase === 'battle') {
                    _emit('relay', {
                        type: 'nexus-fx',
                        kind: ev.kind, section: ev.section || null, player: ev.player || 0,
                        x: ev.x, y: ev.y, prog: ev.prog, thr: ev.thr, sub: ev.sub || ''
                    });
                }
            };
        }

        const _origShowFloatingTextAtTile = showFloatingTextAtTile;
        showFloatingTextAtTile = function(x, y, textValue, kind, opts) {
            _origShowFloatingTextAtTile(x, y, textValue, kind, opts);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                /* Damage-attribution opts (ACHIEVEMENTS_PLAN §5.2 Phase 3):
                   {_dmgAmt,_dmgBy} let the GUEST's display layer restyle a
                   number that breaks ITS OWN Biggest Hit record — the check
                   is viewer-local on both ends, so the host's record styling
                   never leaks across (the relayed kind is the pre-restyle
                   one: this wrapper runs upstream of the display impl). */
                _emit('relay', {
                    type: 'floating-text',
                    x: x, y: y,
                    text: String(textValue ?? ''),
                    kind: kind || 'damage',
                    dmgAmt: (opts && opts._dmgAmt > 0) ? opts._dmgAmt : undefined,
                    dmgBy: (opts && opts._dmgAmt > 0) ? opts._dmgBy : undefined,
                    nt: (opts && opts._noTally) ? 1 : undefined,   // THE TOTAL MATCHES THE LOG: not the shot caster's hit
                    /* THE HIT READ (SPELL_DIRECTOR_PLAN §5 Phase 2): the
                       host's verdict on this hit — type key, % of max HP,
                       crit, weak (1) / resisted (-1), kill — so the guest's
                       number wears the same colour / swell / stamp / glyph /
                       afterglow. Facts only; each end styles (and honours
                       its own EW_DISABLE_CRAFT). */
                    hit: (opts && opts._hitPct != null) ? {
                        t: opts._hitType || undefined, p: opts._hitPct,
                        c: opts._hitCrit ? 1 : undefined, w: opts._hitWeak || undefined,
                        k: opts._hitKill ? 1 : undefined,
                        /* THE HIT SIDE part 3 (2026-11-11): s = the victim's player (the guest paints the number's edge
                           in its own view of that side); wt = the hit's weight, which sized the host's number and never
                           rode along (the guest's numbers missed the punch) */
                        s: (opts._hitP != null) ? opts._hitP : undefined,
                        wt: (opts._hitW >= 0 && opts._hitW <= 3) ? opts._hitW : undefined
                    } : undefined
                });
            }
        };

        /* Key pickup celebration (DOOR 6.3, battle.js playKeySecuredFx): the
           engine-side pickup runs only on the HOST online, so relay it; the
           guest re-runs it locally where its OWN fog gate (inside the
           function) decides whether the position may be shown. */
        const _origPlayKeySecuredFx = window.playKeySecuredFx;
        if (typeof _origPlayKeySecuredFx === 'function') {
            window.playKeySecuredFx = function(x, y, count) {
                _origPlayKeySecuredFx(x, y, count);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'key-fx', x: x, y: y, n: count || 1 });
                }
            };
        }

        /* THE DEATH CLOSE-UP (battle.js playDeathCloseup, called by map.js defeatUnit): deaths resolve only on
           the HOST online, so relay each one; the guest starts the body's death clip (it never ran defeatUnit)
           and runs the same close-up / multi-kill split where its OWN fog gate (inside the function) decides. */
        const _origPlayDeathCloseup = window.playDeathCloseup;
        if (typeof _origPlayDeathCloseup === 'function') {
            window.playDeathCloseup = function(unit) {
                _origPlayDeathCloseup(unit);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && unit && state.phase === 'battle') {
                    _emit('relay', { type: 'death-cam', unitId: unit.id,
                        style: (state._deathStyleById && state._deathStyleById[unit.id]) || null });
                }
            };
        }

        /* THE TRAP SPRING SHOT (battle.js playTrapSpringShot, 2026-11-01): a trap with springCam (the Tesla Coil) going
           off under a walker gets a spell shot. The blast resolves on the HOST only, so relay the shot; the guest runs
           the same function, where its OWN fog / concealment gate (inside the function) decides whether to show it. */
        if (typeof playTrapSpringShot === 'function') {
            const _origPlayTrapSpringShot = playTrapSpringShot;
            playTrapSpringShot = function(x, y, opts) {
                var r = _origPlayTrapSpringShot(x, y, opts);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'trap-spring-cam', x: x, y: y,
                        victimId: (opts && opts.victimId != null) ? opts.victimId : null,
                        spellId: (opts && opts.spellId) || null, name: (opts && opts.name) || '' });
                }
                return r;
            };
            window.playTrapSpringShot = playTrapSpringShot;
        }

        /* Fall/grounding camera dive (battle.js followUnitFall): engine-side
           beat — a grounded flyer / knocked-down unit drops and the camera
           rides down with them. Runs only on the HOST online, so relay it;
           the guest re-runs it locally where its OWN fog/concealment gate
           (_shouldCameraFollowUnit inside the function) decides visibility. */
        const _origFollowUnitFall = followUnitFall;
        followUnitFall = function(unit, opts) {
            _origFollowUnitFall(unit, opts);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && unit && state.phase === 'battle') {
                _emit('relay', {
                    type: 'unit-fall-follow',
                    unitId: unit.id,
                    duration: (opts && opts.duration) || 0
                });
            }
        };
        window.followUnitFall = followUnitFall;

        /* Forced-grounding drop tween (battle.js playForcedFallAnim): the
           engine-side slam (Anchor/Lasso/Gravity Well, the wounded crash)
           now rides the rig down before the "GROUNDED!" pop. Host-only —
           relay it so the guest's unit visibly falls too instead of holding
           its airborne pose until the next state-sync snap. fromZ is read
           BEFORE the engine assigns the grounded z (the wrapper runs at the
           same point), so the guest can replay the same start altitude. The
           GROUNDED floating text itself already rides the floating-text
           relay at touchdown — no extra timing plumbing needed here. */
        const _origPlayForcedFallAnim = playForcedFallAnim;
        playForcedFallAnim = function(unit, toZ) {
            var _netOn = window._NET && window._NET.online;
            // Buffered end-of-round processing: the host tween doesn't run
            // (the buffered replay owns pacing) — don't tween the guest early.
            if ((_netOn && _isHost() || _ewRecOn()) && unit && state.phase === 'battle'
                && !(typeof _bufferingRoundEvents !== 'undefined' && _bufferingRoundEvents)) {
                _emit('relay', {
                    type: 'forced-fall-anim',
                    unitId: unit.id,
                    x: unit.x, y: unit.y,
                    fromZ: unit.z ?? 0,
                    toZ: toZ ?? 0
                });
            }
            return _origPlayForcedFallAnim(unit, toZ);
        };
        window.playForcedFallAnim = playForcedFallAnim;

        /* Post-action camera settle (battle.js armActionCamSettle): the
           debounced "come home from the action shot" return that pulls the
           camera off beat 2's close-up of the target and back onto the ACTOR.
           It runs inside the engine's post-action soft reset, so online it
           only ever fires on the HOST — without the relay the guest replayed
           the cinematic shot and then sat parked, zoomed in on the victim (or
           on the bare tile a terrain/deploy spell aimed at) for the rest of
           the turn. endShot=true on the guest: nothing mirror-side ever ends a
           relayed shot, and the settle refuses to fire while one owns the
           camera. The function itself fog-gates the re-centre on the GUEST's
           own viewer, so a hidden enemy actor settles in place. */
        /* the relay alone: battle.js softResetToUnit's full return (the host's own hand-played unit) moves only the
           host's camera, so the guest watching that unit act gets just the settle (Cube vs Keys report 2026-10-23) */
        window._ewRelayCamSettle = function(unitId, x, y, delayMs, opts) {
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                _emit('relay', {
                    type: 'cam-action-settle',
                    unitId: unitId != null ? unitId : null,
                    x: Number.isFinite(x) ? x : null,
                    y: Number.isFinite(y) ? y : null,
                    delay: delayMs || 0,
                    /* FX-CAM (2026-10-26): the last cast's return — fire only while the shot's framing is pending */
                    pre: !!(opts && opts.requirePre)
                });
            }
        };
        if (typeof window._armActionCamSettle === 'function') {
            const _origArmActionCamSettle = window._armActionCamSettle;
            window._armActionCamSettle = function(unitId, x, y, delayMs, endShot, opts) {
                _origArmActionCamSettle(unitId, x, y, delayMs, endShot, opts);
                window._ewRelayCamSettle(unitId, x, y, delayMs, opts);
            };
        }

        /* Dash/charge follow camera (battle.js animateDashActionCamera): the
           camera rides with the dasher from launch to landing. Engine-side
           (runs inside doSpell's dash/chargeToTarget), so online it only ever
           fires on the HOST — relay the glide so the guest's camera follows
           too. The guest handler fog-gates both endpoints on ITS OWN fog set
           before replaying (a hidden enemy's dash must never trace its path). */
        const _origAnimateDashActionCamera = animateDashActionCamera;
        animateDashActionCamera = function(fromPoint, toPoint, opts) {
            var result = _origAnimateDashActionCamera(fromPoint, toPoint, opts);
            var _netOn = window._NET && window._NET.online;
            if ((_netOn && _isHost() || _ewRecOn()) && fromPoint && toPoint && state.phase === 'battle') {
                _emit('relay', {
                    type: 'dash-cam-follow',
                    fromX: fromPoint.x, fromY: fromPoint.y,
                    toX: toPoint.x, toY: toPoint.y,
                    duration: (opts && opts.duration) || 0,
                    casterId: (opts && opts.casterId) || null,
                    /* charge-shot chrome (2026-08-03): the letterboxed windup→
                       chase cinematic slams the spell name — without this the
                       guest's charge shot ran with an empty title card. */
                    attackName: (opts && opts.attackName) || null
                });
            }
            return result;
        };
        window.animateDashActionCamera = animateDashActionCamera;

        /* Sky-throw visuals (battle.js playSkyGrabFx / playSkyThrowFx): the
           victim hauled up and HELD aloft on grab (the grey saucer parks
           overhead with its beam on), then flung / beam-carried to the landing
           tile. Both run inside doSpell — HOST-only online — so relay them;
           the guest replays them fog-gated with a cosmetic-only impact. The
           spell's display params ride in the relay so the guest never has to
           resolve the def. */
        if (typeof window.playSkyGrabFx === 'function') {
            const _origPlaySkyGrabFx = window.playSkyGrabFx;
            window.playSkyGrabFx = function(caster, target, spell) {
                _origPlaySkyGrabFx(caster, target, spell);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && target && spell && state.phase === 'battle') {
                    _emit('relay', {
                        type: 'sky-grab-fx',
                        casterId: caster ? caster.id : null,
                        targetId: target.id,
                        spellId: spell.id,
                        spellType: spell.spellType || null,
                        carryHeight: spell.carryHeight || 4
                    });
                }
            };
        }
        if (typeof window.playSkyThrowFx === 'function') {
            const _origPlaySkyThrowFx = window.playSkyThrowFx;
            window.playSkyThrowFx = function(target, fromX, fromY, toX, toY, spell, opts) {
                var result = _origPlaySkyThrowFx(target, fromX, fromY, toX, toY, spell, opts);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && target && spell && state.phase === 'battle') {
                    _emit('relay', {
                        type: 'sky-throw-fx',
                        targetId: target.id,
                        fromX: fromX, fromY: fromY, toX: toX, toY: toY,
                        spellId: spell.id,
                        spellType: spell.spellType || null,
                        carryHeight: spell.carryHeight || 4
                    });
                }
                return result;
            };
        }
        /* Vortex fling (tornado/hurricane displacement, battle.js
           playVortexFlingFx): runs inside processHomingWeather — HOST-only
           online — so relay it; the guest replays the lift/spin/hurl with a
           cosmetic impact (positions arrive via state-sync). */
        if (typeof window.playVortexFlingFx === 'function') {
            const _origPlayVortexFlingFx = window.playVortexFlingFx;
            window.playVortexFlingFx = function(target, fromX, fromY, toX, toY, kind, opts) {
                var result = _origPlayVortexFlingFx(target, fromX, fromY, toX, toY, kind, opts);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && target && state.phase === 'battle') {
                    _emit('relay', {
                        type: 'vortex-fling-fx',
                        targetId: target.id,
                        fromX: fromX, fromY: fromY, toX: toX, toY: toY,
                        kind: kind || null
                    });
                }
                return result;
            };
        }

        /* Storm lightning (state.js playStormLightningFx): thunderstorm bolts
           fire from the HOST engine (weather ticks + homing strikes), so
           relay them; the guest replays the bolt fog-gated. */
        if (typeof window.playStormLightningFx === 'function') {
            const _origPlayStormLightningFx = window.playStormLightningFx;
            window.playStormLightningFx = function(x, y) {
                _origPlayStormLightningFx(x, y);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'storm-lightning-fx', x: x, y: y });
                }
            };
        }

        /* 🌋 The quake's shake (battle.js playQuakeShake: a natural Earthquake at the round's end, a cast one from Quake):
           the host engine lands the blow, so relay the shake + rumble; damage and throw-backs arrive via state-sync. */
        if (typeof window.playQuakeShake === 'function') {
            const _origPlayQuakeShake = window.playQuakeShake;
            window.playQuakeShake = function() {
                _origPlayQuakeShake();
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'quake-shake-fx' });
                }
            };
        }

        _postRenderHook = function() {
            _injectTurnBanner();
            _fixPerspectiveLabels();
        };

        function _injectTurnBanner() {
            if (!_isOnline()) return;
            const label = document.getElementById('turnLabel');
            if (!label || state.phase !== 'battle' || state.winner) return;
            const isMyTurn = state.activePlayer === _myPlayer();
            label.textContent = isMyTurn ? '⚔️ YOUR TURN' : '⏳ Opponent\'s Turn';
            label.style.background = isMyTurn ? 'rgba(85,211,138,0.2)' : 'rgba(255,184,77,0.2)';
            label.style.color = isMyTurn ? 'var(--green)' : 'var(--hourglass)';
        }

        const _origContinueMatch = continueToNextMatch;
        continueToNextMatch = async function() {
            if (!_isOnline()) return _origContinueMatch();
            /* a finished match only: the request is a vote, never a restart */
            if (!state.winner && state._winCondition !== 'draw') return;
            var nextMatchBtn = document.getElementById('nextMatchBtn');
            const me = _myPlayer();
            if (!window._NET._rematchState) window._NET._rematchState = {
                1: false,
                2: false
            };
            window._NET._rematchState[me] = true;
            _emit('relay', {
                type: 'rematch-request',
                from: me, matchId: window._NET.matchId
            });

            if (nextMatchBtn) {
                nextMatchBtn.textContent = '✓ Rematch Requested';
                nextMatchBtn.disabled = true;
            }
            if (typeof window._vicRematchNote === 'function' && !(window._NET._rematchState[1] && window._NET._rematchState[2])) window._vicRematchNote('Rematch requested. Waiting for your opponent to accept.', 'wait');
            addLog(`Player ${me} wants a rematch.`);

            if (window._NET._rematchState[1] && window._NET._rematchState[2]) {
                _startOnlineRematch();
            }
        };
        /* THE REMATCH VOTE (timing/counters playtest 2026-11-07 H8: REQUEST REMATCH started a host-only match against a
           team nobody picked while the guest still sat on the old board): ui.js binds the result screen's static button at
           load, BEFORE this file wraps continueToNextMatch, so online it ran the offline "next match" — a new board at once,
           the opponent's seat filled from the old builds. The button calls the wrapper now: a vote, and on both votes the
           party builder for both seats (_startOnlineRematch). */
        (function () {
            var _nmb = document.getElementById('nextMatchBtn');
            if (_nmb) _nmb.onclick = function () { return continueToNextMatch(); };
        })();

        async function _startOnlineRematch() {
            window._NET._rematchState = {
                1: false,
                2: false
            };
            window._NET._rankedResultEmitted = false;
            addLog('Both players agreed — starting rematch!');
            if (_isHost()) {

                transitionTo(GS.PARTY_BUILDER);
                state.winner = null;
                state._winCondition = null; state._winCause = null; state._forfeit = null;   // a draw's marker is its result: left on, the setup board still read as the finished match
                state.teamLockedIn = false;
                hideResultOverlay();

                if (window._NET._lockState) {
                    window._NET._lockState = {
                        host: false,
                        guest: false,
                        guestPartyReceived: false,
                        hostLocked: false
                    };
                }
                window._NET._waitingForOpponent = false;
                window._NET._autoStartFired = false;
                window._NET._chessRolledFor = null;   // THE CHESS POSITIONS: the next match rolls its own position
                /* PvP playtest 2026-11-09 F9: a 5-round room's rematch ran "R1/12" — the room's rounds went into
                   _customRoundLimit once, at room entry (_enterOnlineMode), and the first startMatch spent it; the
                   rematch fell back to the mode's own limit. The room's own rounds go back in for every rematch. */
                var _rmFc = (!window._NET.ranked && window._NET.friendlyConfig) || null;
                if (_rmFc && _rmFc.rounds) state._customRoundLimit = _rmFc.rounds;
                state.showPlayer2Builder = true;
                state.matchNumber = (state.matchNumber || 1) + 1;
                render();
                if (window._broadcastState) window._broadcastState();
            } else {

                state._guestResultShown = false;
                state._guestBoardBuilt = false;
                hideResultOverlay();
            }
            /* THE SQUAD DESK (2026-09-30): the rematch fields the same squad — the ready room again, then the lock by itself
               (the guest re-sends on the host's host-locked, so the order of the two resets never matters) */
            if (window._NET._squad) {
                if (_isGuest() && window._NET._lockState) { window._NET._lockState.guest = false; window._NET._lockState.hostLocked = false; }
                window._NET._waitingForOpponent = false;
                if (window._ewReadyRoomOpen) window._ewReadyRoomOpen();
                setTimeout(function () { if (typeof window._ewSquadAutoLock === 'function') window._ewSquadAutoLock(); }, _isGuest() ? 900 : 300);
            }
        }

        window._executeRemoteAction = function(data) {
            if (_recoveryBlocked()) return;
            if (!data || !data.type) return;
            /* a decided match takes no more orders: a forfeit that crossed the last blow on the wire turned the guest's own win into a loss */
            if (_isHost() && window._ewDecided(state) && { clickTile: 1, engine: 1, triggerEndTurn: 1, useRosterItem: 1, recall: 1, quickMoveTowards: 1, armRepeat: 1, bench: 1, forfeit: 1 }[data.type]) return;
            if ({ clickTile: 1, engine: 1, triggerEndTurn: 1, useRosterItem: 1, recall: 1, quickMoveTowards: 1, armRepeat: 1 }[data.type] &&
                state.shotClock && state.shotClock.activationId != null && data.activationId !== state.shotClock.activationId) {
                _refuseRemote('late', data.unitId);
                return;
            }
            /* THE ACTION UNDER WAY: one order at a time, and only from the unit whose turn it is */
            if (_isHost() && state.phase === 'battle' && !state.winner && !window.EW_NET_OLD_ORDERS
                && !(typeof window._isSimulMode === 'function' && window._isSimulMode())
                && { clickTile: 1, engine: 1, quickMoveTowards: 1, useRosterItem: 1, recall: 1, bench: 1, triggerEndTurn: 1 }[data.type]) {
                if (_remoteBusyNow()) {
                    if (data.type === 'triggerEndTurn') {   // END TURN under the swing: it comes after the blow is paid
                        setTimeout(function() { window._executeRemoteAction(data); }, 80);
                        return;
                    }
                    _refuseRemote('busy', data.unitId);
                    return;
                }
                if (data.type === 'engine' && state._blitzActiveUnitId && data.unitId !== state._blitzActiveUnitId) {
                    _refuseRemote('turn', data.unitId);
                    return;
                }
            }
            state._remoteAction = true;

            var remoteP = _isHost() ? 2 : 1;
            var savedCtrl = state.controllers[remoteP];
            state.controllers[remoteP] = CTRL.LOCAL;

            var _hostUI = {
                selectedUnitId: state.selectedUnitId,
                focusedUnitId: state.focusedUnitId,
                actionMode: state.actionMode,
                actionMenuView: state.actionMenuView,
                selectedTool: state.selectedTool,
                pendingTarget: state.pendingTarget,
                comboPartner: state.comboPartner,
                buildTool: state._buildTool,
                _prevBlitzActiveId: state._blitzActiveUnitId
            };
            try {
                switch (data.type) {
                    case 'clickTile':

                        if (data._ctx) {

                            var _guestSelId = data._ctx.selectedUnitId;
                            if (state._blitzActiveUnitId && _guestSelId && _guestSelId !== state._blitzActiveUnitId) {
                                _guestSelId = state._blitzActiveUnitId;
                            }
                            state.selectedUnitId = _guestSelId;
                            state.actionMode = data._ctx.actionMode;
                            state.selectedTool = data._ctx.selectedTool;
                            state.pendingTarget = data._ctx.pendingTarget;
                            if (data._ctx.buildTool) state._buildTool = data._ctx.buildTool;
                            if (data._ctx.comboPartner) {
                                state.comboPartner = state.units.find(function(u) {
                                    return u.id === data._ctx.comboPartner;
                                }) || null;
                            } else {
                                state.comboPartner = null;
                            }
                        }
                        clickTile(data.x, data.y);
                        break;
                    case 'selectUnit':
                        selectUnit(data.id);
                        break;
                    case 'setTool':
                        setTool(data.mode, data.toolName);
                        break;
                    case 'setActionMode':
                        setActionMode(data.mode);
                        break;
                    case 'triggerEndTurn': {
                        /* Ownership + turn validation (same rigor as 'engine').
                           An unvalidated end-turn was a soft-lock vector: a
                           late/duplicate guest END TURN landing during the
                           host's turn-handoff window (state._blitzActiveUnitId
                           null) re-entered maybeAdvanceTurn mid-advance and
                           could zero ANY unit's AP — including a host unit —
                           via ui.js triggerEndTurn's unguarded `unit.ap = 0`. */
                        if (state.phase === 'battle') {
                            if (state.activePlayer !== remoteP) break;
                            /* Advance already in flight — drop the stale press. */
                            if (!state._blitzActiveUnitId) break;
                            var _etUnit = data._selectedUnitId
                                ? state.units.find(function(u) { return u.id === data._selectedUnitId && !u.dead; })
                                : null;
                            if (_etUnit && _etUnit.player !== remoteP) break;
                        }
                        if (data._selectedUnitId) state.selectedUnitId = data._selectedUnitId;
                        if (data.timeout && state.phase === 'battle') {
                            var _toUnit = state.units.find(function(u) { return u.id === state._blitzActiveUnitId && !u.dead; });
                            if (_toUnit && _toUnit.player === remoteP) {
                                addLog('⏱ Shot clock! ' + _ctName(_toUnit) + "'s turn ends automatically.");
                                if (typeof showFloatingTextForUnit === 'function') showFloatingTextForUnit(_toUnit, '⏱ TIME!', 'debuff', { durationMs: 1200 });
                            }
                        }
                        triggerEndTurn();
                        break;
                    }
                    case 'useRosterItem':
                        useRosterItemButton(data.unitId, data.itemKey);
                        break;
                    case 'bench': {
                        /* ⇄ THE BENCH: the sender's seat is authoritative. A
                           switch needs the sender's living, active unit; a
                           deploy / seat pick needs the pending replacement
                           to be the sender's (battle.js _gauntletPendingReplace). */
                        if (state.phase !== 'battle' || state.winner) break;
                        if (data.fn === 'doSwitch') {
                            var swUnit = state.units.find(function(u) { return u.id === data.unitId && !u.dead; });
                            if (!swUnit || swUnit.player !== remoteP) break;
                            if (state.activePlayer !== remoteP || state._blitzActiveUnitId !== swUnit.id) break;
                            if (typeof doSwitch === 'function') doSwitch(swUnit, data.incomingId || null);
                        } else {
                            var pend = state._gauntletPendingReplace;
                            if (!pend || pend.player !== remoteP) break;
                            if (data.fn === 'seat' && pend.seat) {
                                if (typeof _reserveSeatPick === 'function') _reserveSeatPick(remoteP, data.unitId || null, pend, true);
                            } else if (data.fn === 'deploy' && !pend.seat) {
                                if (typeof _gauntletDeployReserve === 'function') _gauntletDeployReserve(remoteP, data.unitId || null, pend, true);
                            }
                        }
                        break;
                    }
                    case 'forfeit':
                        /* Ownership: a remote client can only forfeit ITSELF —
                           the sender's player number is authoritative, never
                           the payload (a hacked guest sent player:1 to make
                           the HOST forfeit and win instantly). */
                        state.winner = remoteP === 2 ? 1 : 2;
                        if (typeof _forfeitMark === 'function') _forfeitMark(remoteP, 'quit');   // the result screen says who gave it up
                        addLog('Player ' + remoteP + ' forfeits the match.');
                        checkWin();
                        break;
                    case 'recall': {
                        var recallUnit = state.units.find(function(u) { return u.id === data.unitId; });
                        if (recallUnit && typeof doRecall === 'function') doRecall(recallUnit);
                        break;
                    }
                    case 'toggleAuto':
                        /* Ownership: only the sender's OWN auto flag — a guest
                           payload naming player 1 could flip the host onto AI
                           control mid-match. */
                        if (data.player === remoteP) {
                            state.autoPlayers[data.player] = !state.autoPlayers[data.player];
                            addLog('Player ' + data.player + ' auto mode ' + (state.autoPlayers[data.player] ? 'enabled' : 'disabled') + '.');
                            render();
                            if (state.autoPlayers[data.player] && state.activePlayer === data.player) {
                                _origMaybeTriggerComputerTurn();
                            }
                        }
                        break;
                    case 'setTactic': {
                        /* Ownership: only the sender's OWN units, on or off its turn (battle.js setUnitTactic). */
                        var tacUnit = state.units.find(function(u) { return u.id === data.unitId && (!u.dead || !data.tactic); });
                        if (!tacUnit || tacUnit.player !== remoteP) break;
                        if (typeof setUnitTactic === 'function') setUnitTactic(tacUnit.id, data.tactic || null);
                        break;
                    }
                    case 'engine': {
                        /* Direct engine mutator relayed from the guest's HUD
                           (quick-action menu, target submenu, tile actions,
                           More-menu verbs, drag-moves). Validate ownership +
                           turn, then replay authoritatively — the wrappers
                           pass through to the originals while
                           state._remoteAction is set. */
                        var engUnit = state.units.find(function(u) { return u.id === data.unitId && !u.dead; });
                        if (!engUnit || engUnit.player !== remoteP) break;
                        if (state.activePlayer !== remoteP) break;
                        state.selectedUnitId = engUnit.id;
                        state.focusedUnitId = engUnit.id;
                        if (data.tool !== undefined) state.selectedTool = data.tool;
                        switch (data.fn) {
                            case 'doAttack': doAttack(engUnit, data.x, data.y, data.z); break;
                            case 'doSpell': {
                                /* Two-click casts (wave B): the guest's first pick
                                   rides the action — seat it as the engine's own
                                   first pick, keyed to the spell being cast. */
                                if (data.partnerId != null) {
                                    var _tcSp = ((engUnit.spells || []).find(function(s) { return s && s.name === data.tool; })
                                        || (engUnit._raceAbilities || []).find(function(s) { return s && s.name === data.tool; })) || null;
                                    var _tcPk = state.units.find(function(u) { return u.id === data.partnerId && !u.dead; });
                                    state._spellPick1 = (_tcSp && _tcPk) ? { id: _tcPk.id, spellId: _tcSp.id, x: _tcPk.x, y: _tcPk.y } : null;
                                } else if (data.pickX != null && data.pickY != null) {
                                    /* 🚪 Knock Knock's first TILE (the guest picked it locally) */
                                    var _dSp = ((engUnit.spells || []).find(function(s) { return s && s.name === data.tool; })
                                        || (engUnit._raceAbilities || []).find(function(s) { return s && s.name === data.tool; })) || null;
                                    state._spellPick1 = _dSp ? { tile: true, id: null, spellId: _dSp.id, x: data.pickX | 0, y: data.pickY | 0 } : null;
                                } else {
                                    state._spellPick1 = null;
                                }
                                state._tunePick = (data.tuneTo != null && isFinite(data.tuneTo)) ? (data.tuneTo | 0) : null;
                                state._bpPick = (data.bpPick != null && (typeof data.bpPick === 'number' || /^[A-Za-z0-9]{1,12}$/.test(String(data.bpPick)))) ? data.bpPick : null;   // 🎛 the guest's pick (checked again in _mpAfterCast)
                                doSpell(engUnit, data.x, data.y, data.z);
                                state._spellPick1 = null;
                                state._tunePick = null;
                                state._bpPick = null;
                                break;
                            }
                            case 'doMove': doMove(engUnit, data.x, data.y, data.z); break;
                            case 'doJump': doJump(engUnit, data.x, data.y, data.z); break;
                            case 'doClimb': if (typeof doClimb === 'function') doClimb(engUnit, data.x, data.y, data.z); break;
                            case 'doItem': doItem(engUnit, data.x, data.y, data.z); break;
                            case 'usePanacea': if (typeof usePanacea === 'function') usePanacea(engUnit); break;
                            case 'doComboAttack': {
                                var engPartner = state.units.find(function(u) { return u.id === data.partnerId && !u.dead; });
                                if (engPartner) doComboAttack(engUnit, engPartner, data.x, data.y, data.z);
                                break;
                            }
                            case 'doBuildAction':
                                if (typeof doBuildAction === 'function') doBuildAction(engUnit, data.x, data.y, data.tool || 'dig');
                                break;
                            case 'doAltitudeChange':
                                if (typeof doAltitudeChange === 'function') doAltitudeChange(engUnit, data.mode);
                                break;
                            case 'doReshape':
                                if (typeof doReshape === 'function') doReshape(engUnit, data.mode);
                                break;
                            case 'channelNexus':
                                if (typeof channelNexus === 'function') channelNexus(engUnit);
                                break;
                            case 'doEntropyStrike':
                                if (typeof doEntropyStrike === 'function') doEntropyStrike(engUnit, data.strikeType || null);
                                break;
                            case 'doFinisher':
                                if (typeof doFinisher === 'function') doFinisher(engUnit, data.targetId != null ? data.targetId : null);
                                break;
                            case 'doGuard':
                                if (typeof doGuard === 'function') doGuard(engUnit);
                                break;
                            case 'doAstralReturn':
                                if (typeof doAstralReturn === 'function') doAstralReturn(engUnit);
                                break;
                            case 'doCubeTurn':
                                if (typeof doCubeTurn === 'function' && /^(left|right|up|down)$/.test(String(data.dir))) doCubeTurn(engUnit, data.dir);
                                break;
                            case 'cancelSkyThrowGrab':
                                if (typeof cancelSkyThrowGrab === 'function') cancelSkyThrowGrab(engUnit);
                                break;
                            case 'doFaceUnit':
                                if (typeof doFaceUnit === 'function') doFaceUnit(engUnit, data.targetId);
                                break;
                            case 'doInspect':
                                if (typeof doInspect === 'function') doInspect(engUnit, data.x, data.y);
                                break;
                            case 'doWard':
                                if (typeof doWard === 'function') doWard(engUnit, data.x, data.y);
                                break;
                            case 'doDetonate':
                                if (typeof doDetonate === 'function') doDetonate(engUnit);
                                break;
                        }
                        break;
                    }
                    case 'armRepeat': {
                        /* Attack ×N from the guest's quick menu: the repeat
                           queue is drained host-side (endUnitIfDone), so a
                           guest-local queue would never fire — the guest
                           relays the arm instead. Same ownership/turn gates
                           as 'engine'; every queued swing is re-validated by
                           doAttack when it drains. */
                        var rqUnit = state.units.find(function(u) { return u.id === data.unitId && !u.dead; });
                        if (!rqUnit || rqUnit.player !== remoteP) break;
                        if (state.activePlayer !== remoteP) break;
                        var rqN = Math.max(0, Math.min(8, (data.queued | 0)));
                        if (rqN > 0) {
                            state._repeatQueue = { unitId: rqUnit.id, mode: 'attack', tool: null,
                                x: data.x, y: data.y, z: data.z, queued: rqN };
                        }
                        break;
                    }
                    case 'quickMoveTowards': {
                        /* Quick-menu "Move Towards" chase: the chain must run
                           on the HOST — the guest's unit positions only move
                           via state-sync, so a guest-local chain re-reads
                           stale tiles forever (see hud.js _chainMoveTowards).
                           Each step goes through doMove/doJump and is
                           re-validated. */
                        var mtUnit = state.units.find(function(u) { return u.id === data.unitId && !u.dead; });
                        var mtTarget = state.units.find(function(u) { return u.id === data.targetId && !u.dead; });
                        if (!mtUnit || mtUnit.player !== remoteP) break;
                        if (state.activePlayer !== remoteP) break;
                        if (mtTarget && typeof _chainMoveTowards === 'function') _chainMoveTowards(mtUnit, mtTarget);
                        break;
                    }
                }
            } catch (err) {
                console.error('[NET] Remote action error:', err);
            }
            state.controllers[remoteP] = savedCtrl;
            state._remoteAction = false;

            if (state._blitzActiveUnitId === _hostUI._prevBlitzActiveId) {
                state.selectedUnitId = _hostUI.selectedUnitId;
                state.focusedUnitId = _hostUI.focusedUnitId;
                state.actionMode = _hostUI.actionMode;
                state.actionMenuView = _hostUI.actionMenuView;
                state.selectedTool = _hostUI.selectedTool;
                state.pendingTarget = _hostUI.pendingTarget;
                state.comboPartner = _hostUI.comboPartner;
                state._buildTool = _hostUI.buildTool;
            } else {
                /* the active unit changed under the remote action: the guest's _ctx mode (move / attack / a spell) was
                   seated on the host for the replay and must not outlive it — it painted the guest's next unit's tiles
                   on the host's screen (THE OPPONENT'S TILES, 2026-10-07). The host's own unit re-arms through selectUnit. */
                state.actionMode = null;
                state.actionMenuView = 'root';
                state.selectedTool = null;
                state.pendingTarget = null;
                state.comboPartner = null;
            }

            /* While it's the REMOTE player's turn, keep the local top-left
               unit panel MIRRORING the unit the opponent is actually driving
               (their selection or the blitz-active unit) instead of the
               host's stale pre-turn selection — both screens now show the
               same "current unit". Local input on it stays blocked by the
               activePlayer gates in the wrappers above. */
            if (state.phase === 'battle' && !state.winner && state.activePlayer === remoteP) {
                var _mirrorId = (data.type === 'selectUnit' && data.id) ? data.id
                    : (data.unitId || (data._ctx && data._ctx.selectedUnitId) || state._blitzActiveUnitId);
                var _mirrorU = _mirrorId ? state.units.find(function(u) {
                    return u.id === _mirrorId && !u.dead && u.player === remoteP;
                }) : null;
                if (_mirrorU) {
                    state.selectedUnitId = _mirrorU.id;
                    state.focusedUnitId = _mirrorU.id;
                    /* a mirrored selection carries no mode: the host never sees the opponent's move/attack tiles */
                    state.actionMode = null;
                    state.actionMenuView = 'root';
                    state.selectedTool = null;
                    state.pendingTarget = null;
                    state.comboPartner = null;
                }
            }

            if (_pendingCameraEvents.length > 0) {
                _emit('relay', {
                    type: 'camera-events',
                    events: _pendingCameraEvents.slice()
                });
                _pendingCameraEvents.length = 0;
            }

            if (window._broadcastState) {
                if (window._NET && window._NET.syncThrottle) {
                    clearTimeout(window._NET.syncThrottle);
                    window._NET.syncThrottle = null;
                }
                window._NET.lastSyncJson = '';
                window._broadcastState();
            }
        };

        window._enterOnlineMode = function() {

            var startOverlay = document.getElementById('startOverlay');
            if (startOverlay) {
                startOverlay.classList.add('hidden');
                startOverlay.style.display = 'none';
                startOverlay.style.pointerEvents = 'none';
            }

            var lobbyOverlay = document.getElementById('lobbyOverlay');
            if (lobbyOverlay) {
                lobbyOverlay.classList.add('hidden');
                lobbyOverlay.style.display = 'none';
            }

            applyOnlineRules();

            var _net = window._NET;
            if (_net && _net.ranked && _net.matchMapModeId) {

                /* authoritative=true: the server picked this map — the guest
                   guard inside applyGameMode must not swallow it. */
                if (typeof applyGameMode === 'function') {
                    applyGameMode(_net.matchMapModeId, true);
                } else if (typeof window._rawApplyGameMode === 'function') {
                    window._rawApplyGameMode(_net.matchMapModeId);
                }

                if (_net.matchTeamSize && typeof CONFIG !== 'undefined') {
                    var ts = _net.matchTeamSize;
                    CONFIG.teamSize = ts;

                    if (typeof GAME_MODES !== 'undefined') {
                        var gm = GAME_MODES[_net.matchMapModeId];
                        if (gm) {
                            SPAWNS[1] = (gm.spawns[1] || []).slice(0, ts);
                            SPAWNS[2] = (gm.spawns[2] || []).slice(0, ts);

                            var bw = gm.boardWidth || gm.boardSize || 8;
                            var bh = gm.boardHeight || gm.boardSize || 8;
                            while (SPAWNS[1].length < ts) {
                                var idx1 = SPAWNS[1].length;
                                SPAWNS[1].push({ x: idx1 % 2, y: Math.min(Math.floor(idx1 / 2), bh - 1) });
                            }
                            while (SPAWNS[2].length < ts) {
                                var idx2 = SPAWNS[2].length;
                                SPAWNS[2].push({ x: bw - 1 - (idx2 % 2), y: Math.min(bh - 1 - Math.floor(idx2 / 2), bh - 1) });
                            }
                            DEFAULT_BUILDS[1] = (gm.defaultBuilds[1] || []).slice(0, ts);
                            DEFAULT_BUILDS[2] = (gm.defaultBuilds[2] || []).slice(0, ts);
                            while (DEFAULT_BUILDS[1].length < ts) DEFAULT_BUILDS[1].push(UNIT_CLASS);
                            while (DEFAULT_BUILDS[2].length < ts) DEFAULT_BUILDS[2].push(UNIT_CLASS);
                        }
                    }

                    var st = window._gameState;
                    if (st) {
                        [1, 2].forEach(function(player) {
                            var oldSize = (st.partyBuilds[player] || []).length;
                            if (oldSize < ts) {
                                for (var i = oldSize; i < ts; i++) {
                                    st.partyBuilds[player][i] = DEFAULT_BUILDS[player][i] || UNIT_CLASS;
                                    st.partyNames[player][i] = typeof getDefaultUnitName === 'function'
                                        ? getDefaultUnitName(st.partyBuilds[player][i]) : 'Unit';
                                    st.loadouts[player][i] = typeof emptyLoadout === 'function' ? emptyLoadout() : {};
                                    if (!st.partyMeta[player]) st.partyMeta[player] = [];
                                    st.partyMeta[player][i] = {};
                                }
                            } else if (oldSize > ts) {
                                st.partyBuilds[player].length = ts;
                                st.partyNames[player].length = ts;
                                st.loadouts[player].length = ts;
                                if (st.partyMeta[player]) st.partyMeta[player].length = ts;
                            }
                        });
                    }
                }

                if (window._gameState) {
                    window._gameState.isRankedMatch = true;
                }

                activeMultiplayerMode = _net.matchRankedMode || _net.matchMultiplayerMode || 'arena';
                if (typeof window._ewOnlineArenaPrep === 'function') window._ewOnlineArenaPrep(_net.matchMapModeId);   // THE ARENAS ONLINE: the room surveyed now
                console.log('[NET] Applied ranked config: map=' + _net.matchMapModeId + ' team=' + _net.matchTeamSize + ' mode=' + activeMultiplayerMode);
            }

            if (_net && !_net.ranked && _net.friendlyConfig) {
                var fc = _net.friendlyConfig;

                if (fc.mode) {
                    activeMultiplayerMode = fc.mode;
                }

                if (fc.mapId) {
                    /* authoritative=true: host-picked friendly config — must
                       apply on the guest too (see ranked branch above). */
                    if (typeof applyGameMode === 'function') {
                        applyGameMode(fc.mapId, true);
                    } else if (typeof window._rawApplyGameMode === 'function') {
                        window._rawApplyGameMode(fc.mapId);
                    }
                }

                if (fc.teamSize && typeof CONFIG !== 'undefined') {
                    var fts = fc.teamSize;
                    CONFIG.teamSize = fts;
                    if (typeof GAME_MODES !== 'undefined') {
                        var fgm = GAME_MODES[fc.mapId];
                        if (fgm) {
                            SPAWNS[1] = (fgm.spawns[1] || []).slice(0, fts);
                            SPAWNS[2] = (fgm.spawns[2] || []).slice(0, fts);
                            var fbw = fgm.boardWidth || fgm.boardSize || 8;
                            var fbh = fgm.boardHeight || fgm.boardSize || 8;
                            while (SPAWNS[1].length < fts) {
                                var fi1 = SPAWNS[1].length;
                                SPAWNS[1].push({ x: fi1 % 2, y: Math.min(Math.floor(fi1 / 2), fbh - 1) });
                            }
                            while (SPAWNS[2].length < fts) {
                                var fi2 = SPAWNS[2].length;
                                SPAWNS[2].push({ x: fbw - 1 - (fi2 % 2), y: Math.min(fbh - 1 - Math.floor(fi2 / 2), fbh - 1) });
                            }
                            DEFAULT_BUILDS[1] = (fgm.defaultBuilds[1] || []).slice(0, fts);
                            DEFAULT_BUILDS[2] = (fgm.defaultBuilds[2] || []).slice(0, fts);
                            while (DEFAULT_BUILDS[1].length < fts) DEFAULT_BUILDS[1].push(UNIT_CLASS);
                            while (DEFAULT_BUILDS[2].length < fts) DEFAULT_BUILDS[2].push(UNIT_CLASS);
                        }
                    }

                    var fst = window._gameState;
                    if (fst) {
                        [1, 2].forEach(function(player) {
                            var fOldSize = (fst.partyBuilds[player] || []).length;
                            if (fOldSize < fts) {
                                for (var fi = fOldSize; fi < fts; fi++) {
                                    fst.partyBuilds[player][fi] = DEFAULT_BUILDS[player][fi] || UNIT_CLASS;
                                    fst.partyNames[player][fi] = typeof getDefaultUnitName === 'function'
                                        ? getDefaultUnitName(fst.partyBuilds[player][fi]) : 'Unit';
                                    fst.loadouts[player][fi] = typeof emptyLoadout === 'function' ? emptyLoadout() : {};
                                    if (!fst.partyMeta[player]) fst.partyMeta[player] = [];
                                    fst.partyMeta[player][fi] = {};
                                }
                            } else if (fOldSize > fts) {
                                fst.partyBuilds[player].length = fts;
                                fst.partyNames[player].length = fts;
                                fst.loadouts[player].length = fts;
                                if (fst.partyMeta[player]) fst.partyMeta[player].length = fts;
                            }
                        });
                    }
                }

                if (fc.rounds && window._gameState) {
                    window._gameState._customRoundLimit = fc.rounds;
                }
                if (fc.mapId && typeof window._ewOnlineArenaPrep === 'function') window._ewOnlineArenaPrep(fc.mapId);   // THE ARENAS ONLINE: the room surveyed now
                console.log('[NET] Applied friendly config: mode=' + fc.mode + ' map=' + fc.mapId + ' team=' + fc.teamSize + ' rounds=' + fc.rounds);
            }

            if (_myPlayer() === 2) {
                document.body.classList.add('is-p2-viewer');
            }

            if (!window._NET._lockState) {
                window._NET._lockState = {
                    host: false,
                    guest: false,
                    guestPartyReceived: false
                };
            }

            ['devAutoSimBtn', 'devAutoSimBtn2', 'devSimBattleBtn'].forEach(function(id) {
                var el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
            document.querySelectorAll('[id^="devSim"]').forEach(function(el) {
                el.style.display = 'none';
            });

            ['togglePlayer2Builder', 'togglePlayer2Builder2'].forEach(function(id) {
                var el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });

            ['fogToggleBuilder', 'fogToggleBuilder2', 'fogToggleBattle'].forEach(function(id) {
                var el = document.getElementById(id);
                if (el && el.parentElement) el.parentElement.style.display = 'none';
            });

            if (window.render) {
                window.render();
            }
            try {
                if (window.syncMusicToState) window.syncMusicToState();
            } catch (e) {
            }

            /* THE SQUAD DESK (2026-09-30): the squad picked before the lobby takes my seat and locks in by itself */
            if (window._NET && window._NET._squad && typeof window._ewSquadAutoLock === 'function') window._ewSquadAutoLock();
        };

        window._applyRemotePartyConfig = function(data) {
            if (!data) return;
            /* Anti-cheat (host-side): clamp the guest's party to the match
               team size and refuse configs naming unknown races — a modified
               client could otherwise field extra slots or invented units.
               Spell loadouts are re-validated at unit build time
               (trimSpellIdsToSlotBudget), and true account-unlock ownership
               is enforced server-side where the DB lives. */
            var _ts = (typeof CONFIG !== 'undefined' && CONFIG.teamSize) ? CONFIG.teamSize : 4;
            if (Array.isArray(data.builds)) data.builds = data.builds.slice(0, _ts);
            if (Array.isArray(data.loadouts)) data.loadouts = data.loadouts.slice(0, _ts);
            if (Array.isArray(data.meta)) {
                data.meta = data.meta.slice(0, _ts);
                var _raceReg = (typeof RACE_PROFILES !== 'undefined') ? RACE_PROFILES : (window.RACE_PROFILES || null);
                if (_raceReg) {
                    for (var _mi = 0; _mi < data.meta.length; _mi++) {
                        var _mEntry = data.meta[_mi];
                        if (_mEntry && _mEntry.race && !_raceReg[_mEntry.race]) {
                            addLog('⚠️ Rejected opponent party config: unknown unit "' + _mEntry.race + '".');
                            console.warn('[NET GUARD] party-config rejected — unknown race:', _mEntry.race);
                            return;
                        }
                    }
                }
                /* ONE OF EACH (2026-10-21 PvP audit #13): the builder blocks a team that fields a unit twice; the host
                   re-checks the guest's sheet so a modified client can't get round it */
                if (typeof teamDuplicateRaces === 'function') {
                    var _dupR = teamDuplicateRaces(data.meta.filter(function (m) { return m && m.race; }).map(function (m) { return { race: m.race, gender: m.gender }; }));   // (a male and a female of one race are two units, mondo 11-22)
                    if (_dupR.length) {
                        addLog('⚠️ Rejected opponent party config: the same unit twice (' + _dupR.join(', ') + ').');
                        console.warn('[NET GUARD] party-config rejected — duplicate race:', _dupR);
                        return;
                    }
                }
                /* THE DEMO (2026-11-10): a demo room refuses a champ outside the demo roster the same way */
                if (typeof teamDemoBarredRaces === 'function') {
                    var _demoR = teamDemoBarredRaces(data.meta.map(function (m) { return m && m.race; }).filter(Boolean));
                    if (_demoR.length) {
                        addLog('⚠️ Rejected opponent party config: not in the Demo roster (' + _demoR.join(', ') + ').');
                        console.warn('[NET GUARD] party-config rejected — outside the demo roster:', _demoR);
                        return;
                    }
                }
                /* HOMOSAPIEN OUT (2026-10-23): a race that left the roster is refused like an unknown one */
                if (typeof teamRemovedRaces === 'function') {
                    var _goneR = teamRemovedRaces(data.meta.map(function (m) { return m && m.race; }).filter(Boolean));
                    if (_goneR.length) {
                        addLog('⚠️ Rejected opponent party config: a unit that is out of the game (' + _goneR.join(', ') + ').');
                        console.warn('[NET GUARD] party-config rejected — removed race:', _goneR);
                        return;
                    }
                }
            }
            /* THE JOBS REMOVAL (the user 2026-09-27): every build is the one neutral class — whatever the guest sent */
            if (Array.isArray(data.builds)) state.partyBuilds[2] = data.builds.map(function () { return UNIT_CLASS; });
            if (data.loadouts) state.loadouts[2] = data.loadouts;
            /* the guest sends its names as an ARRAY (online.js _sendPartyConfig) — String() of it made one string and every
               guest unit read a single letter of it; each name is clamped instead (2026-09-30) */
            if (data.name && state.partyNames) state.partyNames[2] = Array.isArray(data.name)
                ? data.name.slice(0, _ts).map(function (n) { return String(n == null ? '' : n).slice(0, 24); })
                : String(data.name).slice(0, 24);
            /* THE MASTERY LEVEL: the guest's cosmetic levels, cleaned to whole numbers (a look only, read by no rule) */
            if (Array.isArray(data.meta)) data.meta.forEach(function (m) {
                if (!m || typeof m !== 'object') return;
                var _lv = (typeof unitMasteryClean === 'function') ? unitMasteryClean(m.ulv) : 0;
                if (_lv) m.ulv = _lv; else delete m.ulv;
            });
            if (data.meta && state.partyMeta) state.partyMeta[2] = data.meta;
            /* Spell-tree authority (RULE #2): the HOST re-validates every
               received loadout against the sender's own tree — off-tree or
               disconnected picks are dropped here AND again in createUnit
               (belt and braces; a hacked guest can't smuggle spells). */
            if (Array.isArray(state.partyMeta?.[2]) && typeof window.treeLegalSubset === 'function') {
                state.partyMeta[2].forEach(function (mEntry, mIdx) {
                    if (!mEntry || !Array.isArray(mEntry.customSpells)) return;
                    /* THE JOBS REMOVAL (2026-09-27): no job — the pool is the race's families (+ the
                       loadout's own Adaptable borrow), so the check runs on every slot, never skipped on the build */
                    var mCls = UNIT_CLASS;
                    /* PRIEST + NUN MERGED (2026-10-27): an old merged key (a saved 'nun') is that race's gender (data.js RACE_MERGED) */
                    var mMerged = (typeof RACE_MERGED !== 'undefined') ? RACE_MERGED[String(mEntry.race || '').toLowerCase()] : null;
                    if (mMerged) { mEntry.race = mMerged.race; mEntry.gender = mMerged.gender; }
                    var mFixed = window.treeLegalSubset(mEntry.race || '', mCls, '', mEntry.customSpells, mEntry.gender);
                    if (mFixed.length !== mEntry.customSpells.length) {
                        console.warn('[NET GUARD] spell-tree loadout trimmed for guest slot', mIdx,
                            mEntry.customSpells.length, '→', mFixed.length);
                        mEntry.customSpells = mFixed;
                    }
                    /* THE UPGRADES (SPELL_LIBRARY_PLAN §6.3, Phase 5): the kit's upgrades are re-validated the same way —
                       allowed on that spell, at most 2 each, inside the 16 SP with the spells — createUnit repeats it. */
                    if (mEntry.spellUpgrades != null && typeof window.treeLegalUpgrades === 'function') {
                        var mUps = window.treeLegalUpgrades(mEntry.race || '', mCls, mEntry.customSpells, mEntry.spellUpgrades);
                        if (JSON.stringify(mUps) !== JSON.stringify(mEntry.spellUpgrades)) console.warn('[NET GUARD] spell upgrades trimmed for guest slot', mIdx);
                        mEntry.spellUpgrades = mUps;
                    }
                });
            }

            const lock = window._NET._lockState;
            if (lock) lock.guestPartyReceived = true;

            if (window._ewReadyRoomMark) window._ewReadyRoomMark('opp');
            if (window._NET.ranked || window._NET._squad) {
                addLog('Opponent\'s party received.');
                _tryAutoStartRanked();
            } else {
                addLog('Player 2 has locked in their party.' + (lock && lock.host ? ' Both players ready — click Start Match!' : ''));
            }
            render();
        };

        window._gameState = state;
        window.CTRL = CTRL;
        window.isOnlineMatch = isOnlineMatch;
        window.getLocalPlayer = getLocalPlayer;
        /* The React party builder reads these off window (it used to silently
           fall back to "offline, player 1" because they were never exported —
           which is why SEAL YOUR FATE never showed its waiting state). */
        window._myPlayer = _myPlayer;
        if (typeof ONLINE_RULES !== 'undefined' && !window.ONLINE_RULES) window.ONLINE_RULES = ONLINE_RULES;
        window._startOnlineRematch = _startOnlineRematch;
        window.showVsSplash = showVsSplash;
        window.showResultOverlay = showResultOverlay;
        window.finalizeMatch = finalizeMatch;
        window.GAME_MODES = GAME_MODES;
        window.addLog = addLog;
        /* Genuine guest-guard bypass: applies an AUTHORITATIVE map id (server
           match config / host game-mode relay). Must NOT be a bare alias of
           applyGameMode — the guard inside it silently no-ops for guests,
           which left the guest's activeGameMode stale (loading screen + HUD
           showed the wrong map). */
        window._rawApplyGameMode = function(modeId) {
            return applyGameMode(modeId, true);
        };

        window.focusBoardCameraOnTiles = focusBoardCameraOnTiles;
        window.resetBoardCamera = resetBoardCamera;
        window.playOffensiveActionCamera = playOffensiveActionCamera;

        /* ── SPELL CINEMATICS: standalone beats (SPELL_CINEMATICS.md) ──
           Moments that fire OUTSIDE a cast — the To Be Continued freeze when
           the delayed hit lands at end of round, the Indomitable Will save,
           the Red Eyes glyph. The engine only runs on the HOST, so without
           this wrapper the guest would simply never see them. Payloads are
           plain serialisable data by design. */
        if (window.CineFX && typeof window.CineFX.play === 'function' && !window.CineFX._netWrapped) {
            const _origCineFxPlay = window.CineFX.play;
            window.CineFX.play = function(name, payload) {
                _origCineFxPlay.call(window.CineFX, name, payload);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost()) || _ewRecOn()) {
                    _emit('relay', { type: 'cine-fx', fx: name, payload: payload || {} });
                }
            };
            window.CineFX._netWrapped = true;
        }
        window.getUserZoomScale = getUserZoomScale;
        window.unitFromId = unitFromId;
        window.showAnnouncementBanner = showAnnouncementBanner;
        window.showTurnBanner = showTurnBanner;
        window.showFloatingTextAtTile = showFloatingTextAtTile;

        window.animateJumpArc = animateJumpArc;
        window.animateStrikeLeap = animateStrikeLeap;
        window.playSfx = playSfx;
        window.playUnitSwitchChime = playUnitSwitchChime;

        const _origAnimateWalkPath = animateWalkPath;
        animateWalkPath = function(unit, path, onComplete) {

            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit && path && path.length > 0) {
                _emit('relay', {
                    type: 'walk-anim',
                    unitId: unit.id,
                    fromX: unit.x,
                    fromY: unit.y,
                    fromZ: unit.z ?? 0,
                    path: path.map(function(p) { return { x: p.x, y: p.y, z: p.z ?? 0 }; })
                });
            }
            var result = _origAnimateWalkPath(unit, path, onComplete);
            return result;
        };
        window.animateWalkPath = animateWalkPath;

        const _origAnimateJumpArc = animateJumpArc;
        animateJumpArc = function(unit, fromX, fromY, toX, toY, fromZ, toZ, durationMs, opts) {

            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit) {
                _emit('relay', {
                    type: 'jump-anim',
                    unitId: unit.id,
                    fromX: fromX, fromY: fromY,
                    toX: toX, toY: toY,
                    fromZ: fromZ ?? 0, toZ: toZ ?? 0,
                    durationMs: durationMs || 480,
                    knock: (opts && opts.knock) || undefined,   // THE KNOCK: a hurled body tumbles on the guest too
                    delayMs: (opts && opts.delayMs > 0) ? opts.delayMs : undefined   // THE BLINK READS: a self leap jumps on the shot's cut
                });
            }
            return _origAnimateJumpArc(unit, fromX, fromY, toX, toY, fromZ, toZ, durationMs, opts);
        };

        const _origAnimateStrikeLeap = animateStrikeLeap;
        animateStrikeLeap = function(unit, tx, ty, opts) {
            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit) {
                /* 2026-09-14 THE LEAP: the strike's shape rides along —
                   stopShort / hold / the on-arrival clip flag — primitives
                   only (the callback is rebuilt from `clip` on the guest). */
                var _lo = opts || {};
                _emit('relay', {
                    type: 'strike-leap',
                    unitId: unit.id,
                    tx: tx, ty: ty,
                    opts: {
                        leapMs: _lo.leapMs || 0, holdMs: _lo.holdMs || 0, returnMs: _lo.returnMs || 0,
                        arcScale: (_lo.arcScale != null) ? _lo.arcScale : null,
                        stopShort: _lo.stopShort || 0,
                        targetId: (_lo.targetId != null) ? _lo.targetId : null,
                        clip: !!_lo.clip,
                        stay: !!_lo.stay   // 🔌 THE INTERFACE: no leap, the clip alone (battle.js BASIC_ATTACK_STAYS)
                    }
                });
            }
            return _origAnimateStrikeLeap(unit, tx, ty, opts);
        };

        /* THE CLIP TRAVEL (THE NEW CLIPS, 2026-09-25): a travel clip (a
           lunge / a leap strike / a leaping charge) moves the body on its own
           curve — the board move the guest would otherwise never see (the
           sync just teleports the lander). Primitives only; the guest's rig
           plays the same cast clip from state-sync and the tween rides it. */
        const _origAnimateClipTravel = (typeof animateClipTravel === 'function') ? animateClipTravel : null;
        if (_origAnimateClipTravel) {
            window._ewOrigAnimateClipTravel = _origAnimateClipTravel;
            animateClipTravel = function(unit, tx, ty, opts) {
                var _netOnline = window._NET && window._NET.online;
                if ((_netOnline && _isHost() || _ewRecOn()) && unit) {
                    var _co = opts || {};
                    _emit('relay', {
                        type: 'clip-travel',
                        unitId: unit.id, tx: tx, ty: ty,
                        opts: {
                            fromX: (_co.fromX != null) ? _co.fromX : unit.x,
                            fromY: (_co.fromY != null) ? _co.fromY : unit.y,
                            fromZ: (_co.fromZ != null) ? _co.fromZ : null,
                            toZ: (_co.toZ != null) ? _co.toZ : null,
                            stopShort: _co.stopShort || 0,
                            targetId: (_co.targetId != null) ? _co.targetId : null,
                            waitMs: _co.waitMs || 0, fallbackMs: _co.fallbackMs || 0,
                            oneWay: !!_co.oneWay
                        }
                    });
                }
                return _origAnimateClipTravel(unit, tx, ty, opts);
            };
            window.animateClipTravel = animateClipTravel;
        }

        /* BASIC ATTACK DELIVERY (2026-09-14): the bullet / orb / arrow /
           thrown prop of a basic attack (battle.js playBasicAttackShot) —
           host-only otherwise (playProjectile is never relayed). Delivery
           fields are primitives. */
        const _origPlayBasicAttackShot = playBasicAttackShot;
        playBasicAttackShot = function(unit, target, delivery, flyMs) {
            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit && target && unit.id != null) {   // a fog stand-in (no id) is host-only
                var dv = delivery || (typeof basicAttackDelivery === 'function' ? basicAttackDelivery(unit) : null);
                _emit('relay', {
                    type: 'basic-shot',
                    unitId: unit.id, targetId: target.id,
                    // a shot at a structure (the Cube) has no target unit: the guest aims at the tile
                    toX: target.x, toY: target.y, toZ: target.z != null ? target.z : null,
                    kind: dv ? dv.kind : null, bolt: dv ? dv.bolt : null, proj: dv ? dv.proj : null,
                    flyMs: flyMs || 0
                });
            }
            return _origPlayBasicAttackShot(unit, target, delivery, flyMs);
        };

        /* THE TARGETING RIDERS (SPELL_LIBRARY_PLAN §6.2, Phase 3): the extra shots of a random-target cast and the
           splash ring round a victim run host-side (battle.js playSpellRiderFx). The picks are the host's (seeded
           stream) — the guest never re-rolls: it replays the presentation by ids here and gets the damage by
           state-sync. Fog: a shot shows when either end is visible, a splash when its centre is. */
        if (typeof playSpellRiderFx === 'function') {
            const _origPlaySpellRiderFx = playSpellRiderFx;
            playSpellRiderFx = function(kind, p) {
                var _netOnR = window._NET && window._NET.online;
                if ((_netOnR && _isHost() || _ewRecOn()) && p && !p.remote) {
                    _emit('relay', {
                        type: 'rider-fx', kind: kind,
                        casterId: p.casterId != null ? p.casterId : null,
                        targetId: p.targetId != null ? p.targetId : null,
                        fromId: p.fromId != null ? p.fromId : null,   // THE UPGRADES (Phase 5): a ricochet's bounce flies from the first victim
                        spellId: p.spellId || null,
                        x: p.x != null ? p.x : null, y: p.y != null ? p.y : null,
                        r: p.r || 0, flyMs: p.flyMs || 0
                    });
                }
                return _origPlaySpellRiderFx(kind, p);
            };
            window.playSpellRiderFx = playSpellRiderFx;
        }

        /* 🎱 Knockback / shove / drag animations (2026-07-26 bounce pass).
           Every push, pull, hurl and rebound funnels through these two — they
           were never relayed, so the guest just saw bodies teleport on the
           next state-sync. The relayed steps carry z and the fractional
           "bump" waypoints, so wall slams and pool-ball rebounds read
           identically on both clients. */
        const _origAnimateDisplacementPath = animateDisplacementPath;
        animateDisplacementPath = function(unit, fromX, fromY, steps, perStepMs, opts) {
            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit && steps && steps.length > 0) {
                _emit('relay', {
                    type: 'displace-anim',
                    unitId: unit.id,
                    fromX: fromX,
                    fromY: fromY,
                    steps: steps.map(function(p) {
                        return { x: p.x, y: p.y, z: p.z, bump: p.bump ? 1 : 0 };
                    }),
                    perStepMs: perStepMs || 120,
                    delayMs: (opts && opts.delayMs) || 0,
                    stagger: (opts && opts.stagger) ? 1 : 0,   // THE BODY: the shoved body reels on the guest too
                    knock: (opts && opts.knock) || undefined   // THE KNOCK: push / pull — the same fall / stumble on the guest
                });
            }
            return _origAnimateDisplacementPath(unit, fromX, fromY, steps, perStepMs, opts);
        };
        window.animateDisplacementPath = animateDisplacementPath;

        const _origAnimateDisplacement = animateDisplacement;
        animateDisplacement = function(unit, fromX, fromY, toX, toY, durationMs, opts) {
            var _netOnline = window._NET && window._NET.online;
            if ((_netOnline && _isHost() || _ewRecOn()) && unit && (fromX !== toX || fromY !== toY)) {
                _emit('relay', {
                    type: 'displace-anim',
                    unitId: unit.id,
                    fromX: fromX,
                    fromY: fromY,
                    steps: [{ x: toX, y: toY }],
                    perStepMs: durationMs || 220,
                    delayMs: (opts && opts.delayMs) || 0,
                    stagger: (opts && opts.stagger) ? 1 : 0,
                    knock: (opts && opts.knock) || undefined,   // THE KNOCK
                    charge: (opts && opts.charge) ? 1 : 0,   // THE NEW CLIPS: the charge's RunFast sprint
                    escStyle: (opts && opts.escStyle) || undefined,   // THE ESCAPE LOOKS (FX-5): the body's own path
                    escHide: (opts && opts.escHide) ? 1 : 0
                });
            }
            return _origAnimateDisplacement(unit, fromX, fromY, toX, toY, durationMs, opts);
        };
        window.animateDisplacement = animateDisplacement;

        /* Collision impact beat (shake + thud + spark + tile text). The sfx
           and floating text channels are already relayed on their own, so the
           guest replay mutes both and keeps only the shake + spark. */
        const _origPlayCollisionImpactFx = (typeof playCollisionImpactFx === 'function') ? playCollisionImpactFx : null;
        if (_origPlayCollisionImpactFx) {
            playCollisionImpactFx = function(x, y, kind, opts) {
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && !(opts && opts.remote)) {
                    _emit('relay', {
                        type: 'collision-fx',
                        x: x, y: y, kind: kind,
                        delayMs: (opts && opts.delayMs) || 0,
                        // THE FORCE FIELD: an 'edge' slam carries the face(s) it met
                        dx: (opts && opts.dx) || 0, dy: (opts && opts.dy) || 0,
                        z: (opts && opts.z != null) ? opts.z : null
                    });
                }
                return _origPlayCollisionImpactFx(x, y, kind, opts);
            };
            window.playCollisionImpactFx = playCollisionImpactFx;
        }

        /* ⚔️ The opportunity attack / AUTO ATTACK centre banner (battle.js showOppStrikeBanner) runs host-side: relay
           it with the struck tile, and the guest shows it only when that tile is in its sight (fog gate below). */
        if (typeof showOppStrikeBanner === 'function') {
            const _origShowOppStrikeBanner = showOppStrikeBanner;
            showOppStrikeBanner = function(title, subtitle, x, y) {
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'opp-banner', title: String(title || ''), subtitle: String(subtitle || ''), x: x, y: y });
                }
                return _origShowOppStrikeBanner(title, subtitle, x, y);
            };
            window.showOppStrikeBanner = showOppStrikeBanner;
        }

        /* ONE HIT, ONE RECOIL, ON BOTH SCREENS (performance plan job 07). The recoil rode the snapshot, and nothing sent one at the
           hit: the guest got it whenever the next one left, so a body often never moved and its HP fell up to a second after the
           number. The flash is its own beat now (fog gate: _guestRelayFilter 'unit-flash'), and the hit sends the board at once. */
        if (typeof _realFlashUnit_impl === 'function') {
            const _origFlashImpl = _realFlashUnit_impl;
            let _flashSync = 0;
            _realFlashUnit_impl = function(unitId, kind, keepPanel, played) {   // played: a round-end tick shown from its buffer, the board is already past it
                var _netOn = window._NET && window._NET.online;
                if (!window.EW_NO_HIT_SEQ && (_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle') {
                    _emit('relay', { type: 'unit-flash', unitId: unitId, kind: kind || 'hit' });
                    if (!played && !_flashSync) _flashSync = setTimeout(function() { _flashSync = 0; if (state.phase === 'battle' && window._broadcastState) window._broadcastState(); }, 0);
                }
                return _origFlashImpl(unitId, kind, keepPanel);
            };
            window._ewFlashFromHost = function(unitId, kind) { _origFlashImpl(unitId, kind, true); };
        }

        const _origPlaySfx = playSfx;
        playSfx = function(key, opts) {
            _origPlaySfx(key, opts);
            var _netOn = window._NET && window._NET.online;
            /* the host's own clicks and hovers over its menus are not the other player's to hear */
            var _ownClick = /^ui/.test(key || '') && window.event && window.event.isTrusted && !window.EW_NET_OLD_SFX;
            if (opts && opts.ownSeat && !window.EW_NET_OLD_SFX) _ownClick = true;   // the AP tally plays on both screens by itself, sounds and all
            if ((_netOn && _isHost() || _ewRecOn()) && state.phase === 'battle' && key && !_ownClick) {
                _emit('relay', { type: 'sfx', key: key });
            }
        };
        window.playSfx = playSfx;

        /* Entropy Strike cinematic: the presentation runs host-side inside
           doEntropyStrike (engine relay = host-only), so without this the
           guest got HP drops and relayed sfx but NO banner/panels/sigils.
           Relay the cinematic by id; the guest replays it with no applyHit
           (damage arrives via state-sync) and muted sfx (the 'sfx' relay
           already carries those). */
        /* ☠ The finisher's cinematic: same contract as the strike's — the
           host relays the execution by ids ('finisher-cine'), the guest
           replays the same director with no applyHit, muted sfx. */
        const _origFinPlayCinematic = (typeof _finPlayCinematic === 'function') ? _finPlayCinematic : null;
        if (_origFinPlayCinematic) {
            _finPlayCinematic = function(unit, target, hooks) {
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && unit && target && !(hooks && hooks.remote)) {
                    _emit('relay', {
                        type: 'finisher-cine',
                        unitId: unit.id,
                        targetId: target.id,
                        finisherId: (hooks && hooks.finisherId) || null
                    });
                }
                return _origFinPlayCinematic(unit, target, hooks);
            };
            window._finPlayCinematic = _finPlayCinematic;
        }

        const _origEwsPlayCinematic = (typeof _ewsPlayCinematic === 'function') ? _ewsPlayCinematic : null;
        if (_origEwsPlayCinematic) {
            _ewsPlayCinematic = function(unit, targets, allies, hooks) {
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && unit && !(hooks && hooks.remote)) {
                    _emit('relay', {
                        type: 'entropy-cine',
                        unitId: unit.id,
                        /* the apocalypse: the guest must run the SAME director
                           (same fixed timings, same banner, same VFX flavour) */
                        strikeType: (hooks && hooks.strikeType) || null,
                        targetIds: (targets || []).map(function(t) { return t && t.id; }),
                        allyIds: (allies || []).map(function(a) { return a && a.id; })
                    });
                }
                return _origEwsPlayCinematic(unit, targets, allies, hooks);
            };
            window._ewsPlayCinematic = _ewsPlayCinematic;
        }

        /* Combo dual-tech cinematic: same deal — doComboAttack runs host-only,
           so the cut-in page / converge streams / impact signature are
           relayed with the host's exact beat timings. The guest re-decides
           panel visibility for its own fog view inside the presentation. */
        const _origComboPlayPresentation = (typeof _comboPlayPresentation === 'function') ? _comboPlayPresentation : null;
        if (_origComboPlayPresentation) {
            _comboPlayPresentation = function(initiator, partner, target, combo, T) {
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && initiator && partner && target && !(T && T.remote)) {
                    _emit('relay', {
                        type: 'combo-cine',
                        initiatorId: initiator.id, partnerId: partner.id, targetId: target.id,
                        T: {
                            ccOK: !!(T && T.ccOK),
                            sourceHold: T ? T.sourceHold : 0,
                            launchAt: T ? T.launchAt : 0,
                            hitAt: T ? T.hitAt : 0,
                            hitGap: T ? T.hitGap : 0,
                            projMs: T ? T.projMs : 0,
                            hits: (T && T.hits) || 1
                        }
                    });
                }
                return _origComboPlayPresentation(initiator, partner, target, combo, T);
            };
            window._comboPlayPresentation = _comboPlayPresentation;
        }

        if (typeof VFX3D !== 'undefined' && VFX3D.fire) {
            const _origVFX3Dfire = VFX3D.fire;
            VFX3D.fire = function(phase, spellId, params) {
                var result = _origVFX3Dfire.call(VFX3D, phase, spellId, params);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn())) {

                    var safeParams = {};
                    if (params) {
                        /* sx/sy are the SOURCE tile spelling used by the
                           battle.js travel handlers (beam / teleport) and by
                           the staging intents — without them on this list the
                           guest replayed beams from tile 0,0 with range 0 and
                           dropped teleport/staging effects entirely. */
                        ['tx', 'ty', 'tz', 'sx', 'sy', 'fromX', 'fromY', 'dx', 'dy', 'range',
                         'spellType', 'casterX', 'casterY', 'aoeRadius', 'cx', 'cy',
                         'toX', 'toY', 'fromZ', 'toZ', 'flyMs', 'headGlow',
                         /* a fog-clamped shot's origin: no gun / bow / thrown prop by the victim (G-O pass) */
                         'hideGunRig',
                         /* the aimed body's tile (a wide beam's side lane) */
                         'ax', 'ay',
                         'staggerMs', 'includePrimary', 'arriveMs', 'part', 'strikeIn',
                         /* staging (cinematic grammar) beat params */
                         'weight', 'archetype', 'dimMs', 'holdMs',
                         /* timeline cue params (Spell Lab 'cue' intent) —
                            without these the guest gets a cue with no fx
                            name and silently drops it */
                         'fx', 'anchor', 'scale', 'tint', 'durMs',
                         /* action tile glow (2026-09-02) — key / colour /
                            per-tile stagger ride the staging beats so the
                            guest lights the same ground on the same clock */
                         'glowKey', 'glowHostile', 'glowStagger', 'mark',
                         /* the pulled body's id (a P-Z pull's own line follows it) */
                         'uid',
                         /* 🎩 a Magician's trick: his side, for the rim colour (battle.js _magicianFx) */
                         'owner',
                         /* 💗 the Neon Sign Girl's sign tube: which shape it bends into, grown or not (battle.js _nsBeginCast) */
                         'shape', 'big'].forEach(function(k) {
                            if (params[k] !== undefined) safeParams[k] = params[k];
                        });
                        if (params.hitTiles) {
                            safeParams.hitTiles = params.hitTiles.map(function(t) {
                                return { x: t.x, y: t.y };
                            });
                        }
                        /* THE 3D LINE (2026-09-25): a zigzag beam's stitch points
                           carry their LEVEL too — {x, y, z} copies */
                        if (Array.isArray(params.beamPath)) {
                            safeParams.beamPath = params.beamPath.map(function(t) {
                                return { x: t.x, y: t.y, z: t.z };
                            });
                        }
                        // tile-list params (wall segments, chain hops) — plain
                        // {x,y} copies so nothing non-serializable rides along
                        ['tiles', 'chain'].forEach(function(k) {
                            if (Array.isArray(params[k])) {
                                safeParams[k] = params[k].map(function(t) {
                                    return { x: t.x, y: t.y };
                                });
                            }
                        });
                    }
                    _emit('relay', {
                        type: 'vfx3d',
                        phase: phase,
                        spellId: spellId,
                        params: safeParams
                    });
                }
                return result;
            };
        }

        /* ── Cosmetic VFX siblings relay (2026-07-26) ────────────────────
           VFX3D.fire is relayed above, but its sibling entry points never
           were — heals, buffs, debuffs, dashes, status pops, level-ups,
           blood, teleports, zones, and the generic projectile/beam/aoe
           streams all existed on the HOST only. One generic wrapper:
           primitive args ride a 'vfx3d-x' relay; the guest fog-gates each
           fn's anchor tiles (map below) and replays.
           fireCombo is deliberately absent — the combo-cine relay already
           replays the full presentation (streams included) on the guest. */
        if (typeof VFX3D !== 'undefined') {
            /* fn → [x,y] argument-index pairs used as fog anchors */
            window._VFXX_ANCHORS = {
                fireHeal:           [[0, 1]],
                fireMana:           [[0, 1]],
                fireBuff:           [[0, 1]],
                fireDebuff:         [[0, 1]],
                fireLevelUp:        [[0, 1]],
                fireStatus:         [[1, 2]],
                fireBlood:          [[0, 1]],
                fireDash:           [[0, 1], [2, 3]],
                fireTeleportLegacy: [[0, 1], [2, 3]],
                fireZone:           [[0, 1]],
                projectile:         [[0, 1], [2, 3]],
                beam:               [[0, 1], [2, 3]],
                aoe:                [[0, 1]],
                /* real 3D rock / ice-spear projectiles (boulder hurl, lump of
                   coal, ice lance…) — host-only before 2026-08-15, guests only
                   got the particle stream. Trailing opts ({spellId}) is
                   primitives-only, so the generic serializer carries it. */
                spawnBoulderProjectile3D: [[0, 1], [2, 3]],
                spawnIceSpearProjectile3D: [[0, 1], [2, 3]],
                /* hand-authored 3D saucers called directly from battle.js
                   (host-only online): the War of the Worlds fleet and the
                   Probe's hovering craft. Args are (tx, ty, ...primitives),
                   so the generic wrapper serializes them as-is. */
                sigUFOFleet3D:      [[0, 1]],
                spawnProbeDescent3D:[[0, 1]],
                /* Trunk Throw's tumbling tree (battle.js calls it directly; host-only until the FX-3 look fix, 2026-10-26) */
                spawnTrunkThrow3D:  [[0, 1], [2, 3]],
                /* THE VFX CLEANUP B11: Stasis Beam's lance (battle.js calls it directly: (fromTx, fromTy, toTx, toTy,
                   {color, coreColor, ms})); the guest drew no beam at all */
                sigSpiralBeam3D:    [[0, 1], [2, 3]],
                /* action tile glow for attacks / bane throws / detonations
                   (2026-09-02): (sx, sy, tx, ty, opts) — fog anchors on
                   both ends; the renderer drops any hidden tile itself. */
                tileGlow:           [[0, 1], [2, 3]],
                /* the _spell3DGeometry registry's public door (2026-09-13,
                   THE CAPSTONE PASS): battle.js fires '<id>:mark' at a
                   delayed cast, '<id>:dash' at a dash, and the end-of-round
                   apparitions (Crystal Ball, Prophecy) through it — all
                   host-only before. Args (spellId, tx, ty, r, extra) — the
                   trailing bag keeps its primitive fields (fromX / fromY). */
                fireGeometry:       [[1, 2]],
                /* THE JUICE HIT (2026-11-04, mondo: "shouldnt p2 have the same freeze as p1?"): the impact freeze, the white
                   blink and the screen kick of every hit — (tx, ty, weight, freezeMs, kill, unitId, attackerId), the victim's
                   tile is the fog anchor. Before this the guest got no per-hit freeze at all. THE HIT SIDE (2026-11-11): the
                   attacker's id rides as the 7th primitive; the guest's renderer shows the attacker tell only when its own
                   fog lets it see that unit (three-renderer.js hitSide). */
                juiceHit:           [[0, 1]],
            };
            Object.keys(window._VFXX_ANCHORS).forEach(function(fnName) {
                var _origSib = VFX3D[fnName];
                if (typeof _origSib !== 'function') return;
                VFX3D[fnName] = function() {
                    var args = Array.prototype.slice.call(arguments);
                    var result = _origSib.apply(VFX3D, args);
                    var _netOn = window._NET && window._NET.online;
                    if ((_netOn && _isHost() || _ewRecOn())) {
                        /* JSON-safe payload: primitives ride as-is, a trailing
                           opts object is reduced to its primitive fields */
                        var safe = args.map(function(a) {
                            if (a == null || typeof a === 'number'
                                || typeof a === 'string' || typeof a === 'boolean') return a;
                            if (typeof a === 'object' && !Array.isArray(a)) {
                                var o = {};
                                for (var k in a) {
                                    if (typeof a[k] === 'number' || typeof a[k] === 'string'
                                        || typeof a[k] === 'boolean') o[k] = a[k];
                                }
                                return o;
                            }
                            return null;
                        });
                        _emit('relay', { type: 'vfx3d-x', fn: fnName, args: safe });
                    }
                    return result;
                };
            });
        }

        /* ── Support / self-cast spell camera relay (2026-07-26) ─────────
           The two-beat "gift" shot (_playSupportCineShot) and the self-cast
           hero shot (via _spellFocusCamera) run HOST-side in battle.js —
           without these relays the guest kept a static camera for every
           non-offensive cast: the biggest "buffs feel flat online" gap.
           Split to avoid double-fire: _playSupportCineShot relays itself;
           _spellFocusCamera relays only when it did NOT delegate to the
           support shot (self hero shot / flat pan). Guest-side fog gating
           happens inside the replayed functions against the guest's own
           vision. */
        const _origPlaySupportCineShot = (typeof _playSupportCineShot === 'function') ? _playSupportCineShot : null;
        if (_origPlaySupportCineShot) {
            _playSupportCineShot = function(unit, target, opts) {
                var result = _origPlaySupportCineShot(unit, target, opts);
                var _netOn = window._NET && window._NET.online;
                if (result && (_netOn && _isHost() || _ewRecOn()) && unit && target) {
                    _emit('relay', {
                        type: 'support-cine',
                        casterId: unit.id || null,
                        cx: unit.x, cy: unit.y,
                        casterPlayer: unit.player || null,
                        tgtId: target.id != null ? target.id : null,
                        tx: target.x, ty: target.y,
                        /* FX-CAM THE LANDING: the mover a blink / escape / reel lands on that tile */
                        landId: (target._landUnit && target._landUnit.id != null) ? target._landUnit.id : null,
                        /* THE DODGE READS (2026-11-03): the run's length (the glide to the landing matches it) and the caster's
                           level on its start tile (the guest's synced copy may already stand on the landing) */
                        travelMs: (opts && opts.travelMs > 0) ? opts.travelMs : undefined,
                        cz: (unit.z != null) ? unit.z : undefined,
                        spellName: (opts && opts.spellName) || null,
                        spellId: (opts && opts.spellId) || null
                    });
                }
                return result;
            };
            window._playSupportCineShot = _playSupportCineShot;
        }

        /* THE PLAY-OUT HOLD (2026-10-20): an action's timeline keeps the Horologe down for its whole play-out
           (battle.js _holdPlayout, read by boardBusy). The guest's menu gate reads its own copy, so the host relays it. */
        if (typeof window._ewHoldPlayout === 'function') {
            const _origHoldPlayout = window._ewHoldPlayout;
            window._ewHoldPlayout = function(ms) {
                _origHoldPlayout(ms);
                if (window._NET && window._NET.online && _isHost()) _emit('relay', { type: 'playout-hold', ms: ms });
            };
        }

        const _origSpellFocusCamera = (typeof _spellFocusCamera === 'function') ? _spellFocusCamera : null;
        if (_origSpellFocusCamera) {
            _spellFocusCamera = function(casterUnit, tx, ty, opts) {
                var result = _origSpellFocusCamera(casterUnit, tx, ty, opts);
                var _netOn = window._NET && window._NET.online;
                if ((_netOn && _isHost() || _ewRecOn()) && casterUnit
                    && !(result && result.mode === 'support')) {
                    _emit('relay', {
                        type: 'spell-focus-cam',
                        casterId: casterUnit.id || null,
                        cx: casterUnit.x, cy: casterUnit.y,
                        casterPlayer: casterUnit.player || null,
                        tx: tx, ty: ty,
                        /* THE SPELL DIRECTOR (2026-09-23): a bare call recovers the
                           id inside battle.js — read it off the RESULT, else the
                           guest's self shot ran no director (RULE #2). */
                        spellName: (opts && opts.spellName) || (result && result.spellName) || null,
                        spellId: (opts && opts.spellId) || (result && result.spellId) || null
                    });
                }
                return result;
            };
            window._spellFocusCamera = _spellFocusCamera;
        }

        /* THE BOOT GUARD (2026-10-27, mondo's iPad): resetGame() runs under PARTY_BUILDER and renders, so one throw
           inside it (a 3D engine that never loaded on that browser, a missing built-in) skipped the TITLE transition
           below and the page opened on the party builder with the ENTER / title screen hidden. The title always comes
           up now; the error still goes to the console and the ?ewdiag=1 report. */
        try { resetGame(); } catch (e) {
            console.error('[Boot] resetGame failed — the title still shows', e);
            try { if (window._ewDiag) window._ewDiag.jsErrors.push('boot resetGame — ' + ((e && e.message) || e) + ' ' + String((e && e.stack) || '').split('\n').slice(0, 3).join(' | ')); } catch (x) {}
        }

        transitionTo(GS.TITLE);
        try { render(); } catch (e) { console.error('[Boot] title render failed', e); }

        (function() {
            'use strict';

            const NET = {
                socket: null,
                role: null,
                roomCode: null,
                connected: false,
                online: false,
                myPlayer: null,
                syncThrottle: null,
                lastSyncJson: '',
                ranked: false,
                matchMapModeId: null,
                matchTeamSize: null,
                opponentElo: null,
                rejoinToken: null,
                friendlyConfig: null,
                _lockState: {
                    host: false,
                    guest: false,
                    guestPartyReceived: false,
                    hostLocked: false
                },
                _waitingForOpponent: false,
                _autoStartFired: false
            };
            window._NET = NET;

            /* THE NEXT ROOM (2026-10-07, mondo: "we are not able to play 2 games in a row without getting stuck at the vs screen
               of the 2nd match"): the result screen's Main Menu (backToMainMenu's online wrapper) dropped the socket but kept the
               last match's start flags — _autoStartFired stayed true, so the host of the next room returned from
               _tryAutoStartRanked before it started and both seats sat in the ready room. Every way out of a room, and every new
               room, clears the per-match flags here. `leaving` also drops the room's config and squad copy. */
            window._ewResetOnlineMatchFlags = function (leaving) {
                NET._autoStartFired = false;
                NET._waitingForOpponent = false;
                NET._friendlyStartPending = false;
                NET._lockState = { host: false, guest: false, guestPartyReceived: false, hostLocked: false };
                NET._guestArenaReady = null;
                NET._arenaWaitFor = null;
                NET._arenaWaitOver = null;
                NET._chessRolledFor = null;   // THE CHESS POSITIONS: every match rolls its own
                NET._rematchState = null;
                NET._rankedResultEmitted = false;
                NET.lastSyncJson = '';
                NET._leanSent = null;
                /* the guest's per-match latches (the result screen, the board build) start clean in every room (H7) */
                if (window._gameState) { window._gameState._guestResultShown = false; window._gameState._guestBoardBuilt = false; }
                window._ewIntroRemoteSkip = false;
                window._ewRemoteMatchReady = false;
                window._ewRemoteIntroDone = false;
                if (leaving) {
                    NET.friendlyConfig = null;
                    NET.matchMapModeId = null;
                    NET.matchTeamSize = null;
                    NET.matchRankedMode = null;
                    NET._squad = null;
                    NET._wasInMatch = false;
                    try { if (window._ewReadyRoomClose) window._ewReadyRoomClose(true); } catch (e) {}
                }
            };

            (function() {
                var _counterSocket = null;
                function _updateCounterUI(count, data) {
                    window._ewOnlineCount = count | 0;   // the headquarters reads it: the other operatives on shift (Room 86, 2026-09-11)
                    /* THE ROOM (PvP demo lobby): the humans searching Quick Play, in all and per queue ("4:arena") */
                    window._ewSearchCount = (data && typeof data.searching === 'number') ? data.searching | 0 : 0;
                    window._ewQueueCounts = (data && data.queues && typeof data.queues === 'object') ? data.queues : {};
                    var el = document.getElementById('mmOnlineCount');
                    var numEl = document.getElementById('mmOnlineNum');
                    if (el && numEl) {
                        numEl.textContent = count;
                        el.style.display = count > 0 ? '' : 'none';
                    }
                    try { if (typeof window._lrPaintOnline === 'function') window._lrPaintOnline(); } catch (e) {}
                }
                function _connectCounter() {
                    if (_counterSocket) return;
                    try {
                        _counterSocket = io(window.location.origin, {
                            transports: ['websocket', 'polling'],
                            reconnection: true,
                            reconnectionDelay: 5000,
                            query: { ewc: '1' }   // THE ROOM: the server counts players by these, one per open game
                        });
                        _counterSocket.on('player-count', function(data) {
                            if (data && typeof data.count === 'number') {
                                _updateCounterUI(data.count, data);
                            }
                        });
                        _counterSocket.on('disconnect', function() {
                            _updateCounterUI(0);
                        });
                    } catch(e) {
                        console.warn('[NET] Counter socket failed:', e);
                    }
                }

                setTimeout(_connectCounter, 1500);
            })();

            var _friendlyMode = 'arena';
            var _friendlySize = 5;   // 5v5 THE DEFAULT (2026-12-16); the squad's size sets it (_friendlySquadTeam)
            var _friendlyMapId = 'medium';
            /* the room opens on Arena, so it opens on Arena's own round limit (it said 15 until Arena was clicked again —
               online playtest 2026-10-23) */
            var _friendlyRounds = (typeof MULTIPLAYER_MODES !== 'undefined' && MULTIPLAYER_MODES[_friendlyMode]
                && MULTIPLAYER_MODES[_friendlyMode].roundLimit) || 20;

            var _queueTeamSize = 5;
            var _queueTimerInterval = null;
            var _queueStartTime = 0;
            var _inQueue = false;

            /* ══ THE READY ROOM (2026-09-30, THE SQUAD DESK) ══════════════════════════════════════════════════════════════
               The squad was picked before the lobby (map.js _openSquadDesk → window._ewSquad, copied to NET._squad at
               room-full), so nobody builds a party in the lobby any more: both seats seat their squad and lock in by
               themselves (_ewSquadAutoLock), the host starts the match the moment both are in (_tryAutoStartRanked, friendly
               rooms too). This full-screen card covers the wait: you and your squad against the opponent (their faces stay
               hidden until the fight), the mode, the drawn map, and each side's state. It sits under the match loading
               screen (.ls-overlay, z 10001) and fades out once that is up, the phase turns to battle, or the session ends.
               UI-only: nothing on `state`, nothing relayed (each seat draws its own from the lock relays it already gets). */
            var _rr = null;   // { el, poll, onKey, meLocked, oppLocked }
            function _rrLabelMode(id) {
                var m = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[id] : null;
                return (m && m.label) || (id ? id.charAt(0).toUpperCase() + id.slice(1) : 'Arena');
            }
            function _rrLabelMap(id) {
                var g = (typeof GAME_MODES !== 'undefined') ? GAME_MODES[id] : null;
                return (g && (g.label || g.name)) || 'Random';
            }
            function _rrEsc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
            function _rrOpen() {
                _rrClose(true);
                var sq = NET._squad;
                if (!sq) return;
                var prof = null;
                try { prof = window.ProfileSystem && window.ProfileSystem.getActiveProfile(); } catch (e) {}
                var myName = (prof && prof.username) || 'You', myElo = (prof && typeof prof.elo === 'number') ? prof.elo : null;
                var fc = NET.friendlyConfig || {};
                var modeId = NET.ranked ? (NET.matchRankedMode || 'arena') : (fc.mode || 'arena');
                var mapId = NET.ranked ? NET.matchMapModeId : fc.mapId;
                var faceHtml = function (s) { return (typeof window._sqFaceHtml === 'function') ? window._sqFaceHtml(s) : ''; };
                var _rrTeams = NET.ranked ? (NET.matchTeamSize || 4) : (fc.teamSize || sq.slots.length);   // THE ARENA SIZES: the room's size, 4v4 or 5v5
                var mine = sq.slots.map(function (s, i) { return '<span class="rr-slot" style="--i:' + i + '">' + faceHtml(s) + '<em>' + _rrEsc(s.unitName || '') + '</em></span>'; }).join('');
                /* THE ROOM (PvP demo lobby, mondo 2026-11-11 "Build as drawn"): both squads were on screen in the room, so the
                   card shows the opponent's too (NET._lobbyOpp, from the server's lobby-state); hidden only without it */
                var opp = NET._lobbyOpp || null;
                var oppFaces = (opp && Array.isArray(opp.faces) && opp.faces.length) ? opp.faces : null;
                var theirs = oppFaces
                    ? oppFaces.map(function (s, i) { return '<span class="rr-slot" style="--i:' + i + '">' + faceHtml(s) + '<em>' + _rrEsc(s.unitName || '') + '</em></span>'; }).join('')
                    : sq.slots.map(function (_, i) { return '<span class="rr-slot rr-slot-hidden" style="--i:' + i + '"><span class="sq-face"><i></i><b>?</b></span><em>&nbsp;</em></span>'; }).join('');
                var oppMeta = [NET.ranked && NET.opponentElo ? 'ELO ' + NET.opponentElo : '', opp && opp.team ? opp.team : ''].filter(Boolean).join(' · ')
                    || (oppFaces ? 'Squad' : 'Squad hidden until the fight');
                var el = document.createElement('div');
                el.id = 'ewReadyRoom';
                el.className = 'rr ' + (NET.myPlayer === 2 ? 'rr-p2' : 'rr-p1');
                el.innerHTML = '<div class="rr-bg"></div><div class="ls-grain"></div><div class="rr-streak"></div>'
                    + '<div class="rr-kicker">' + (NET.ranked ? 'Online PvP · Quick Play' : 'Online PvP · Friendly Match') + '</div>'
                    + '<div class="rr-stage">'
                    +   '<div class="rr-side rr-me"><div class="rr-name">' + _rrEsc(myName) + '</div>'
                    +     '<div class="rr-meta">' + (myElo != null ? 'ELO ' + myElo + ' · ' : '') + _rrEsc(sq.name || 'Team') + '</div>'
                    +     '<div class="rr-faces">' + mine + '</div>'
                    +     '<div class="rr-state" id="rrMeState"><i></i><span>Locking in</span></div></div>'
                    +   '<div class="rr-vs"><span>VS</span></div>'
                    +   '<div class="rr-side rr-opp"><div class="rr-name">' + _rrEsc(NET.opponentName || 'Opponent') + '</div>'
                    +     '<div class="rr-meta">' + _rrEsc(oppMeta) + '</div>'
                    +     '<div class="rr-faces">' + theirs + '</div>'
                    +     '<div class="rr-state" id="rrOppState"><i></i><span>Locking in</span></div></div>'
                    + '</div>'
                    + '<div class="rr-info"><span>Mode</span><b>' + _rrEsc(_rrLabelMode(modeId)) + '</b><span>Map</span><b>' + _rrEsc(_rrLabelMap(mapId)) + '</b><span>Teams</span><b>' + _rrTeams + 'v' + _rrTeams + '</b></div>'
                    + '<div class="rr-status" id="rrStatus"><span class="rr-dots"><i></i><i></i><i></i></span><span id="rrStatusText">Waiting for both squads</span></div>'
                    + '<button class="rr-leave" type="button">Leave</button>';
                document.body.appendChild(el);
                var leave = el.querySelector('.rr-leave');
                if (leave) leave.addEventListener('click', function () {
                    try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                    _rrClose(true);
                    if (typeof backToMainMenu === 'function') backToMainMenu(); else if (typeof window.backToMainMenu === 'function') window.backToMainMenu();
                });
                /* the builder sleeps underneath: its keys (ENTER locks, ESC backs out) must not fire through the card */
                var onKey = function (e) { if (_rr && e.key !== 'Tab') { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') e.preventDefault(); } };
                window.addEventListener('keydown', onKey, true);
                _rr = { el: el, poll: null, onKey: onKey, meLocked: false, oppLocked: false };
                requestAnimationFrame(function () { requestAnimationFrame(function () { if (_rr && _rr.el === el) el.classList.add('is-on'); }); });
                try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                /* out once the loading screen is up, the session ends, or the board goes live — the last only after the card
                   has seen the setup phase (a rematch opens it while the old result still stands on the guest's mirror) */
                var seenSetup = false;
                _rr.poll = setInterval(function () {
                    var st = window._gameState;
                    if (st && st.phase === 'setup' && !st.winner) seenSetup = true;
                    if (!NET.online || document.querySelector('.ls-overlay') || (seenSetup && st && st.phase === 'battle')) _rrClose(false);
                }, 250);
            }
            function _rrClose(now) {
                if (!_rr) return;
                var r = _rr;
                _rr = null;
                if (r.poll) clearInterval(r.poll);
                window.removeEventListener('keydown', r.onKey, true);
                if (now) { if (r.el.parentNode) r.el.parentNode.removeChild(r.el); return; }
                r.el.classList.add('is-out');
                setTimeout(function () { if (r.el.parentNode) r.el.parentNode.removeChild(r.el); }, 700);
            }
            function _rrMark(side) {
                if (!_rr) return;
                var id = side === 'me' ? 'rrMeState' : 'rrOppState';
                if (side === 'me') { if (_rr.meLocked) return; _rr.meLocked = true; } else { if (_rr.oppLocked) return; _rr.oppLocked = true; }
                var s = document.getElementById(id);
                if (s) { s.classList.add('is-ready'); var t = s.querySelector('span'); if (t) t.textContent = 'Ready'; }
                var sideEl = _rr.el.querySelector(side === 'me' ? '.rr-me' : '.rr-opp');
                if (sideEl) { sideEl.classList.remove('is-locked'); void sideEl.offsetWidth; sideEl.classList.add('is-locked'); }
                try { if (typeof playDoorSfx === 'function') playDoorSfx('stamp', { volume: 0.55 }); } catch (e) {}
                var txt = document.getElementById('rrStatusText');
                if (txt) txt.textContent = (_rr.meLocked && _rr.oppLocked) ? 'Both squads ready · deploying' : (_rr.meLocked ? 'Waiting for ' + (NET.opponentName || 'the opponent') : 'Locking in your squad');
                if (_rr.meLocked && _rr.oppLocked) _rr.el.classList.add('is-go');
            }
            window._ewReadyRoomOpen = _rrOpen;
            window._ewReadyRoomClose = _rrClose;
            window._ewReadyRoomMark = _rrMark;

            /* the lock itself: the squad onto MY seat, then the ordinary lock (the applyPartyBuild wrapper sends the guest's
               party / relays host-locked and starts the match when both are in) */
            window._ewSquadAutoLock = function () {
                if (!NET.online || !NET._squad) return false;
                /* THE ARENA SIZES (2026-10-17): a 5v5 room needs a squad of 5 — a squad of 4 never locks in short-handed */
                var _need = (typeof CONFIG !== 'undefined' && CONFIG.teamSize) ? CONFIG.teamSize : 4;
                if (NET._squad.slots.length < _need) {
                    var _t = document.getElementById('rrStatusText');
                    if (_t) _t.textContent = 'This room is ' + _need + 'v' + _need + '. Leave and deploy a squad of ' + _need + ' on the squad desk.';
                    var _st = document.getElementById('rrMeState');
                    if (_st) { var _sp = _st.querySelector('span'); if (_sp) _sp.textContent = 'Squad too small'; }
                    console.warn('[SQUAD] the room is ' + _need + 'v' + _need + ', the squad has ' + NET._squad.slots.length);
                    return false;
                }
                /* THE DEMO (2026-11-10): a demo room fields the demo roster only — a squad with a champ outside it (or an
                   unlock this account does not own yet) never locks in; the status line says which */
                if (typeof demoModeOn === 'function' && demoModeOn()) {
                    var _dBar = NET._squad.slots.map(function (s) { return String((s && s.race) || '').toLowerCase(); })
                        .filter(function (r, i, a) { return r && a.indexOf(r) === i && typeof isUnitUnlocked === 'function' && !isUnitUnlocked(r); });
                    if (_dBar.length) {
                        var _dNames = _dBar.map(function (r) { return (typeof RACE_PROFILES !== 'undefined' && RACE_PROFILES[r] && RACE_PROFILES[r].label) || r; }).join(', ');
                        var _dt = document.getElementById('rrStatusText');
                        if (_dt) _dt.textContent = 'This room plays the Demo roster. Not available: ' + _dNames + '. Leave and deploy a squad from the Demo roster.';
                        var _dst = document.getElementById('rrMeState');
                        if (_dst) { var _dsp = _dst.querySelector('span'); if (_dsp) _dsp.textContent = 'Not in the Demo'; }
                        console.warn('[SQUAD] demo room: outside the demo roster or locked:', _dBar);
                        return false;
                    }
                }
                var seat = NET.myPlayer === 2 ? 2 : 1;
                if (typeof window._ewApplySquad !== 'function' || !window._ewApplySquad(seat, NET._squad)) return false;
                NET._waitingForOpponent = false;
                setTimeout(function () {
                    if (!NET.online || !NET._squad) return;
                    var ok = false;
                    try { ok = (typeof applyPartyBuild === 'function') && applyPartyBuild(false) !== false; } catch (e) { console.error('[SQUAD] auto lock failed', e); }
                    if (ok) _rrMark('me');
                }, 450);
                return true;
            };

            /* ══ THE ROOM (PvP demo lobby, 2026-11-11, mondo approved "Build as drawn") ══════════════════════════════════════
               The first five minutes for a stranger. A friendly room no longer starts 1.5 s after the friend types the code:
               both seats sit in THE ROOM (#lobbyHosting): the code with COPY CODE / COPY INVITE LINK, a P1 and a P2 seat (name,
               squad faces, team name, a lamp: EMPTY / IN ROOM / NOT READY / READY), the MATCH RULES (the host edits them with
               the same chips, lists and stepper as before; the guest sees each change live) and LEAVE ROOM (BACK) / READY
               (CONFIRM). Both READY lamps start the server's 3 s countdown; room-full then starts the match on the path it
               always took (the ready-room card, the loading screen). A rule change clears both lamps (server.js). Quick Play
               shows the same screen as MATCH FOUND with a 5 s countdown and no READY; LEAVE sends the other seat back to
               searching. Everything here is drawn from the server's lobby-state (UI-only, nothing on `state`, nothing in the
               host snapshots), so both seats see the same room (RULE #2). */
            var _lr = { st: null, goEnd: 0, goShown: -1, ticker: null, flash: '', flashBad: false, flashUntil: 0, lastReady: null };
            var _LR_KEYS = { arena: 1, tdm: 1, clash: 1 };
            function _lrEl(id) { return document.getElementById(id); }
            function _lrProfileName() {
                try { var p = window.ProfileSystem && window.ProfileSystem.getActiveProfile(); if (p && p.username) return String(p.username); } catch (e) {}
                return 'Player';
            }
            function _lrMastery(race) {
                try { if (race && window.ProfileSystem && typeof window.ProfileSystem.unitMasteryLevel === 'function') return window.ProfileSystem.unitMasteryLevel(race) || 1; } catch (e) {}
                return 0;
            }
            /* my seat as the other player sees it: the profile's name, the squad's faces (race, gender, unit name, Mastery level) */
            function _lrMySeat() {
                var sq = window._ewSquad;
                var faces = (sq && Array.isArray(sq.slots)) ? sq.slots.map(function (s) {
                    /* THE MASTERY LEVEL (mondo 2026-11-11): each unit's cosmetic level rides the seat, so the other player sees it */
                    return { race: (s && s.race) || '', gender: (s && s.gender) || 'male', unitName: (s && s.unitName) || '', lv: _lrMastery(s && s.race) };
                }) : [];
                return { name: _lrProfileName(), team: (sq && sq.name) || '', faces: faces };
            }
            window._lrMySeat = _lrMySeat;
            function _lrModeGoal(mode) {
                var m = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[mode] : null;
                if (mode === 'arena') return 'Destroy their Cube, find all ' + ((m && m.keysToWin) || 5) + ' Keys, or wipe them out. When the rounds run out, the Arena score wins.';
                if (mode === 'tdm') return 'Most kills when the rounds run out wins. A wipeout wins at once.';
                if (m && m.isClash) return 'Classic JRPG battle, no movement. Wipe out the enemy party to win.';
                return (m && m.desc) || '';
            }
            function _lrIsClash(mode) { var m = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[mode] : null; return !!(m && m.isClash); }
            function _lrRounds(mode, rounds) {
                if (_lrIsClash(mode)) return '∞';
                var m = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[mode] : null;
                return String(rounds || (m && m.roundLimit) || 20);
            }
            function _lrMapLabel(cfg) {
                if (!cfg) return 'Random';
                if (_lrIsClash(cfg.mode)) return 'The Clash stage';
                if (cfg.mapChoice) return _friendlySiteLabel(cfg.mapChoice);
                if (cfg.mapChoice === '' || cfg.mapChoice == null) return 'Random';
                return 'Random';
            }
            function _lrBoardLabel(cfg) {
                if (!cfg || _lrIsClash(cfg.mode)) return cfg && _lrIsClash(cfg.mode) ? 'Fixed stage' : 'Random';
                var b = parseInt(cfg.boardChoice, 10) || 0;
                return b ? (b + '×' + b) : 'Random';
            }
            /* the room's rules as this seat should show them */
            function _lrRules(st) {
                if (st && st.ranked) {
                    var mid = NET.matchMapModeId, gm = (typeof GAME_MODES !== 'undefined' && mid) ? GAME_MODES[mid] : null;
                    var side = gm ? (gm.boardWidth || gm.boardSize || 0) : 0;
                    var mode = NET.matchRankedMode || 'arena';
                    return { mode: mode, teamSize: NET.matchTeamSize || 4, rounds: 0,
                             mapLabel: _lrIsClash(mode) ? 'The Clash stage' : ((gm && (gm.label || gm.name)) ? String(gm.label || gm.name).replace(/\s+\d+×\d+$/, '') : 'Random'),
                             boardLabel: _lrIsClash(mode) ? 'Fixed stage' : (side ? side + '×' + side : 'Random'), demo: false };
                }
                var cfg = (NET.role === 'host') ? _friendlyGetConfig() : ((st && st.config) || NET.friendlyConfig || null);
                if (!cfg) return { mode: 'arena', teamSize: 4, rounds: 0, mapLabel: 'Random', boardLabel: 'Random', demo: false, pending: true };
                return { mode: cfg.mode || 'arena', teamSize: cfg.teamSize || 4, rounds: cfg.rounds || 0, mapLabel: _lrMapLabel(cfg), boardLabel: _lrBoardLabel(cfg), demo: !!cfg.demo };
            }
            /* what keeps a squad from crossing in this room: too few vessels, or champs outside a Demo room's roster */
            function _lrSeatBlock(seat, rules, mine) {
                if (!seat || !Array.isArray(seat.faces) || !seat.faces.length || !rules) return '';
                var need = _lrIsClash(rules.mode) ? 4 : (rules.teamSize || 4);
                if (seat.faces.length < need) return mine
                    ? 'Your squad has ' + seat.faces.length + '. This room is ' + need + 'v' + need + ': leave and deploy a squad of ' + need + '.'
                    : 'Their squad has ' + seat.faces.length + '. This room is ' + need + 'v' + need + '.';
                if (rules.demo && typeof demoRaceIn === 'function') {
                    var bar = [];
                    seat.faces.forEach(function (f) {
                        var r = String((f && f.race) || '').toLowerCase();
                        var ok = demoRaceIn(r) && (!mine || typeof isUnitOwned !== 'function' || isUnitOwned(r));
                        if (r && !ok && bar.indexOf(r) < 0) bar.push(r);
                    });
                    if (bar.length) {
                        var names = bar.map(function (r) { return (typeof RACE_PROFILES !== 'undefined' && RACE_PROFILES[r] && RACE_PROFILES[r].label) || r; }).join(', ');
                        return mine ? 'This room plays the Demo roster. Not available: ' + names + '. Leave and deploy a Demo squad.'
                                    : 'Outside the Demo roster: ' + names + '.';
                    }
                }
                return '';
            }
            function _lrSeatHtml(role, st, rules, lampBump) {
                var seat = st.seats ? st.seats[role] : null, other = role === 'host' ? 'guest' : 'host', p = role === 'host' ? 1 : 2;
                var mine = (NET.role === 'guest' ? 'guest' : 'host') === role;
                var tag = 'P' + p + ' · ' + (p === 1 ? 'Blue' : 'Red') + (!st.ranked && role === 'host' ? ' · <em>Host</em>' : '');
                var need = _lrIsClash(rules.mode) ? 4 : (rules.teamSize || 4);
                if (!seat) {
                    var dash = '';
                    for (var i = 0; i < need; i++) dash += '<span class="sq-face"></span>';
                    return '<div class="lr-seat lr-win p' + p + ' is-empty"><span class="lr-tag">' + tag + '</span><span class="lr-lamp"><i></i>Empty</span>'
                        + '<div class="lr-name">Waiting for your friend…<span class="lr-k">Send the code or the invite link</span></div>'
                        + '<div class="lr-faces">' + dash + '</div></div>';
                }
                var ready = !!(st.ready && st.ready[role]), lamp;
                if (st.ranked) lamp = '<span class="lr-lamp is-ready"><i></i>' + (st.elo && st.elo[role] != null ? 'ELO ' + _rrEsc(st.elo[role]) : 'Ready') + '</span>';
                else if (ready) lamp = '<span class="lr-lamp is-ready' + (lampBump ? ' is-on' : '') + '"><i></i>Ready</span>';
                else lamp = '<span class="lr-lamp is-in"><i></i>' + (st.seats && st.seats[other] ? 'Not ready' : 'In room') + '</span>';
                var faces = (seat.faces || []).map(function (f) { return (typeof window._sqFaceHtml === 'function') ? window._sqFaceHtml(f) : ''; }).join('');
                var n = (seat.faces || []).length;
                var team = n ? '<span class="lr-team"><b>' + _rrEsc(seat.team || 'Squad') + '</b>' + n + (n === 1 ? ' vessel' : ' vessels') + '</span>'
                             : '<span class="lr-team"><b>Picking a squad…</b></span>';
                var block = _lrSeatBlock(seat, rules, mine);
                return '<div class="lr-seat lr-win p' + p + (mine ? ' is-me' : '') + '"><span class="lr-tag">' + tag + '</span>' + lamp
                    + '<div class="lr-name">' + _rrEsc(seat.name || ('Player ' + p)) + (mine ? '<small>You</small>' : '') + '</div>'
                    + '<div class="lr-faces">' + faces + team + '</div>'
                    + (block ? '<div class="lr-warn">' + _rrEsc(block) + '</div>' : '') + '</div>';
            }
            function _lrMyRole() { return NET.role === 'guest' ? 'guest' : 'host'; }
            function _lrOtherName(st) {
                var o = st && st.seats ? st.seats[_lrMyRole() === 'host' ? 'guest' : 'host'] : null;
                return (o && o.name) || (_lrMyRole() === 'host' ? 'P2' : 'the host');
            }
            function _lrStatus(st, rules) {
                var me = _lrMyRole(), other = me === 'host' ? 'guest' : 'host';
                if (_lr.goEnd > Date.now()) {
                    var n = Math.max(1, Math.ceil((_lr.goEnd - Date.now()) / 1000));
                    return { html: (st.ranked ? 'Starting in ' : 'Both ready · starting in ') + '<span class="lr-count" id="lrCount">' + n + '</span>', cls: 'is-go' };
                }
                if (_lr.flash && _lr.flashUntil > Date.now()) return { html: _rrEsc(_lr.flash), cls: _lr.flashBad ? 'is-bad' : '' };
                if (st.ranked) return { html: 'Starting…', cls: 'is-go' };
                var block = _lrSeatBlock(st.seats && st.seats[me], rules, true);
                if (block) return { html: 'Your squad cannot play in this room', cls: 'is-bad' };
                var mr = !!(st.ready && st.ready[me]), or = !!(st.ready && st.ready[other]), on = _rrEsc(_lrOtherName(st));
                if (!st.seats || !st.seats[other]) return { html: mr ? 'You are ready · waiting for P2 to join' : 'Waiting for P2 to join', cls: '' };
                if (_lrSeatBlock(st.seats[other], rules, false)) return { html: on + '\'s squad cannot play in this room', cls: 'is-bad' };
                if (mr && !or) return { html: 'Waiting for ' + on + ' to press READY', cls: '' };
                if (!mr && or) return { html: on + ' is ready · ' + (me === 'guest' ? 'read the rules, then press READY' : 'press READY to start'), cls: '' };
                return { html: (me === 'host' ? on + ' joined · ' : '') + 'read the rules, then press READY', cls: '' };
            }
            function _lrRender() {
                var st = _lr.st, frame = _lrEl('lrFrame');
                if (!st || !frame) return;
                var quick = !!st.ranked, me = _lrMyRole(), rules = _lrRules(st);
                frame.classList.toggle('is-guest', quick || me === 'guest');
                frame.classList.toggle('is-quick', quick);
                var k = _lrEl('lrKicker'), t = _lrEl('lrTitle'), by = _lrEl('lrRulesBy');
                if (k) k.textContent = quick ? 'Online PvP · Quick Play · Ranked' : 'Online PvP · Friendly match';
                if (t) t.textContent = quick ? 'Match Found' : 'The Room';
                if (by) by.textContent = quick ? 'Drawn by the server' : (me === 'host' ? 'You are the host' : 'Set by the host');
                var code = _lrEl('lobbyRoomCode'); if (code && st.code) code.textContent = st.code;
                /* the rules (the host's own controls stay as they are; the read-only values are for the guest and Quick Play) */
                var set = function (id, v) { var e = _lrEl(id); if (e && e.textContent !== v) e.textContent = v; };
                set('lrModeV', _rrLabelMode(rules.mode));
                set('lrGoal', _lrModeGoal(rules.mode));
                set('lrMapV', rules.pending ? '…' : rules.mapLabel);
                set('lrBoardV', rules.pending ? '…' : rules.boardLabel);
                var ts = _lrIsClash(rules.mode) ? 4 : (rules.teamSize || 4);
                set('lrTeamsV', ts + 'v' + ts);
                set('lrTeamsNote', quick ? 'The queue you searched' : (_lrIsClash(rules.mode) ? 'Clash is always 4v4' : 'Set by the host\'s squad') + (rules.demo ? ' · Demo roster' : ''));
                set('lrRoundsV', _lrRounds(rules.mode, rules.rounds));
                set('lrRoundsNote', _lrIsClash(rules.mode) ? 'No round limit · fight to the wipeout' : '');
                /* the seats */
                var seats = _lrEl('lrSeats');
                if (seats) {
                    var bump = _lr.lastReady && st.ready ? { host: st.ready.host && !_lr.lastReady.host, guest: st.ready.guest && !_lr.lastReady.guest } : { host: false, guest: false };
                    seats.innerHTML = _lrSeatHtml('host', st, rules, bump.host) + '<div class="lr-vs">VS</div>' + _lrSeatHtml('guest', st, rules, bump.guest);
                    if ((bump.host || bump.guest)) { try { if (typeof playDoorSfx === 'function') playDoorSfx('stamp', { volume: 0.5 }); } catch (e) {} }
                }
                _lr.lastReady = st.ready ? { host: !!st.ready.host, guest: !!st.ready.guest } : null;
                /* the footer */
                var s = _lrStatus(st, rules), el = _lrEl('lobbyHostStatus');
                if (el) { el.className = 'lr-status' + (s.cls ? ' ' + s.cls : ''); el.innerHTML = s.html; }
                _lr.goShown = _lr.goEnd > Date.now() ? Math.ceil((_lr.goEnd - Date.now()) / 1000) : -1;
                var leave = _lrEl('lrLeaveBtn'); if (leave) leave.textContent = quick ? '‹ Leave' : '‹ Leave room';
                var wrap = _lrEl('lrReadyWrap'), btn = _lrEl('lrReadyBtn');
                if (wrap) wrap.style.display = quick ? 'none' : '';
                if (btn && !quick) {
                    var mine = !!(st.ready && st.ready[me]);
                    var blocked = !!_lrSeatBlock(st.seats && st.seats[me], rules, true) || !!rules.pending;
                    btn.textContent = mine ? 'Ready ✓' : 'Ready';
                    btn.classList.toggle('is-on', mine);
                    btn.disabled = blocked && !mine;
                }
            }
            window._lrRender = _lrRender;
            function _lrTick() {
                if (!_lr.st) return;
                var now = Date.now();
                if (_lr.flash && _lr.flashUntil && _lr.flashUntil <= now) { _lr.flash = ''; _lr.flashUntil = 0; _lrRender(); return; }
                if (!(_lr.goEnd > now)) { if (_lr.goShown > 0) { _lr.goShown = -1; _lrRender(); } return; }
                var n = Math.max(1, Math.ceil((_lr.goEnd - now) / 1000));
                if (n === _lr.goShown) return;
                _lr.goShown = n;
                var c = _lrEl('lrCount');
                if (!c) { _lrRender(); c = _lrEl('lrCount'); }
                if (c) { c.textContent = n; c.classList.remove('is-tick'); void c.offsetWidth; c.classList.add('is-tick'); }
                try { if (typeof playSfx === 'function') playSfx('uiCursorMove'); } catch (e) {}
            }
            function _lrShow(st) {
                _lr.st = st;
                if (!_lr.ticker) _lr.ticker = setInterval(_lrTick, 150);
                if (st && st.seats) {
                    var o = st.seats[_lrMyRole() === 'host' ? 'guest' : 'host'];
                    NET._lobbyOpp = o ? JSON.parse(JSON.stringify(o)) : null;   // the ready-room card shows their squad too
                    if (o && o.name) NET.opponentName = o.name;
                }
                if (st && !st.goIn && !(st.ranked && _lr.goEnd > Date.now())) _lr.goEnd = 0;
                else if (st && st.goIn > 0 && !(_lr.goEnd > Date.now())) _lr.goEnd = Date.now() + st.goIn * 1000;
                _showPage('lobbyHosting');
                _lrRender();
            }
            /* a match session left over (a page reloaded mid-match, then walked back to the lobby while its old seat was
               still held): a new room, join or search starts clean — else the new room's events read as "already started"
               and the host never saw its guest arrive. Same steps as backToMainMenu's online wrapper. */
            function _lrDropStaleSession() {
                if (!NET.online) return;
                var sock = NET.socket;
                try { if (sock && sock.connected) sock.emit('leave-room'); } catch (e) {}
                try { if (window._ewSeatHoldStop) window._ewSeatHoldStop(); } catch (e) {}
                NET.online = false;
                NET.socket = null;
                try { if (sock) sock.disconnect(); } catch (e) {}
                NET.connected = false; NET.role = null; NET.myPlayer = 1; NET.roomCode = null; NET.ranked = false;
                NET._wasInMatch = false; NET._rematchState = null; NET.rejoinToken = null; NET._bootRejoin = false; NET._squadKept = false;
                try { var pill = document.getElementById('netStatusIndicator'); if (pill) pill.remove(); } catch (e) {}
                try { if (typeof window._ewResetOnlineMatchFlags === 'function') window._ewResetOnlineMatchFlags(true); } catch (e) {}
                try { ['ew_rejoinToken', 'ew_rejoinRoom', 'ew_rejoinRole', 'ew_rejoinMap', 'ew_rejoinSquad'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (e) {}
                try { if (typeof window._ewHideReconnectBanner === 'function') window._ewHideReconnectBanner(); } catch (e) {}
            }
            function _lrReset() {
                if (_lr.ticker) clearInterval(_lr.ticker);
                _lr = { st: null, goEnd: 0, goShown: -1, ticker: null, flash: '', flashBad: false, flashUntil: 0, lastReady: null };
                NET._lobbyOpp = null;
            }
            window._lrReset = _lrReset;
            function _lrFlash(text, bad, ms) {
                _lr.flash = text; _lr.flashBad = !!bad; _lr.flashUntil = Date.now() + (ms || 4000);
                _lrRender();
            }
            /* the socket's room events (online.js _connectSocket registers them) */
            window._lrOnState = function (st) {
                if (!st || NET.online) return;   // room-full already started the match
                if (NET.roomCode && st.code && st.code !== NET.roomCode) return;
                _lrShow(st);
            };
            window._lrOnGo = function (d) {
                if (!_lr.st || NET.online) return;
                _lr.goEnd = Date.now() + Math.max(1, (d && d.seconds) || 3) * 1000;
                _lr.goShown = -1;
                _lrRender();
                try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
            };
            window._lrOnRulesChanged = function () {
                if (!_lr.st || NET.online) return;
                _lr.goEnd = 0;
                _lrFlash(_lrMyRole() === 'host' ? 'Rules changed · both players press READY again' : 'The host changed the rules · read them, then press READY again', false, 5000);
            };
            window._lrOnLeft = function () {
                if (!_lr.st || NET.online) return;
                _lr.goEnd = 0;
                _lrFlash(_lrOtherName(_lr.st) + ' left the room · the code still works', true, 5000);
                try { if (typeof playSfx === 'function') playSfx('uiError'); } catch (e) {}
            };
            /* the host closed the room (or it went stale): back to Friendly, saying so */
            window._lrOnClosed = function (d) {
                if (NET.online) return;
                var why = d && d.reason === 'stale' ? 'The room closed after two hours with nobody in it.' : 'The host closed the room.';
                _lrReset();
                window.lobbyBackToFriendlyMain();
                _setStatus('lobbyJoinStatus', why, 'error');
            };
            /* Quick Play: the other seat left during the VS countdown — back to searching, same mode */
            window._lrOnCancelled = function () {
                if (NET.online) return;
                _lrReset();
                NET.roomCode = null; NET.ranked = false; NET.matchMapModeId = null; NET.matchTeamSize = null; NET.matchRankedMode = null;
                NET.opponentName = null; NET.opponentElo = null;
                if (window.lobbyShowQuickPlay) window.lobbyShowQuickPlay();
                if (window.lobbyJoinQueue) window.lobbyJoinQueue();
                _setStatus('lobbyQueueStatus', 'Your opponent left · searching again…', 'waiting');
            };
            /* the socket dropped while sitting in a room before the start: that room is gone on the server */
            window._lrOnLost = function () {
                if (!_lr.st || NET.online) return false;
                var quick = !!_lr.st.ranked;
                _lrReset();
                var sock = NET.socket; NET.socket = null;
                try { if (sock) sock.disconnect(); } catch (e) {}
                NET.role = null; NET.roomCode = null; NET.ranked = false;
                if (quick) { if (window.lobbyShowQuickPlay) window.lobbyShowQuickPlay(); _lrQueueFoot('Connection lost. Press SEARCH to look again.', true); }
                else { _showPage('lobbyFriendlyMain'); _setStatus('lobbyJoinStatus', 'Connection lost. The room is closed: host or join again.', 'error'); }
                return true;
            };

            window.lobbyToggleReady = function () {
                var st = _lr.st;
                if (!st || st.ranked || !NET.socket || NET.online) return;
                var me = _lrMyRole(), on = !(st.ready && st.ready[me]);
                if (on) {
                    var block = _lrSeatBlock(st.seats && st.seats[me], _lrRules(st), true);
                    if (block) { _lrFlash(block, true, 6000); try { if (typeof playSfx === 'function') playSfx('uiError'); } catch (e) {} return; }
                }
                NET.socket.emit('lobby-ready', { ready: on });
                try { if (typeof playSfx === 'function') playSfx(on ? 'uiButtonConfirm' : 'uiCursorMove'); } catch (e) {}
            };
            window.lobbyLeaveRoom = function () {
                try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                if (_lr.st && _lr.st.ranked) {
                    /* Quick Play: out of this match (the other seat goes back to searching); this seat stops on Quick Play */
                    _lrReset();
                    var sock = NET.socket; NET.socket = null;
                    try { if (sock) sock.disconnect(); } catch (e) {}
                    NET.role = null; NET.roomCode = null; NET.ranked = false; NET.matchMapModeId = null; NET.matchTeamSize = null; NET.matchRankedMode = null;
                    if (window.lobbyShowQuickPlay) window.lobbyShowQuickPlay();
                    _lrQueueFoot('You left the match. Press SEARCH to look again.', false);
                    return;
                }
                window.lobbyBackToFriendlyMain();
            };
            function _lrCopy(text, btnId, done) {
                var btn = _lrEl(btnId);
                if (btn && !btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);   // a second click mid-flash keeps the real label
                var label = btn ? btn.getAttribute('data-label') : '';
                var ok = function () {
                    if (!btn) return;
                    btn.style.minWidth = btn.offsetWidth + 'px';   // the shorter "copied" word must not pull the code box sideways
                    btn.textContent = done; btn.classList.add('is-done');
                    clearTimeout(btn._lrCopyT);
                    btn._lrCopyT = setTimeout(function () { btn.textContent = label; btn.classList.remove('is-done'); btn.style.minWidth = ''; }, 1600);
                    try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                };
                var fallback = function () {
                    try {
                        var ta = document.createElement('textarea');
                        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
                        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); ok();
                    } catch (e) { _lrFlash('Copy it by hand: ' + text, false, 10000); }   // the status line, never the button (a long link broke the head)
                };
                try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, fallback); return; } } catch (e) {}
                fallback();
            }
            function _lrInviteUrl(code) { return window.location.origin + window.location.pathname + '?join=' + encodeURIComponent(code); }
            window.lobbyCopyCode = function () { if (NET.roomCode) _lrCopy(NET.roomCode, 'lrCopyCode', 'Copied ✓'); };
            window.lobbyCopyInvite = function () { if (NET.roomCode) _lrCopy(_lrInviteUrl(NET.roomCode), 'lrCopyLink', 'Link copied ✓'); };

            /* THE INVITE LINK: ?join=CODE. The page remembers the code (and drops it from the address bar so a reload does not
               join twice); ENTER on the title goes to the team room ("JOINING ROOM X") and DEPLOY joins (map.js) */
            (function _lrReadInvite() {
                try {
                    var m = /[?&]join=([A-Za-z]{5})\b/.exec(window.location.search || '');
                    if (!m) return;
                    window._ewInvite = m[1].toUpperCase();
                    var q = (window.location.search || '').replace(/([?&])join=[A-Za-z]{5}\b&?/, '$1').replace(/[?&]$/, '');
                    if (window.history && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname + q + window.location.hash);
                } catch (e) {}
            })();
            window._lrJoinInvite = function () {
                var code = window._ewInvite;
                window._ewInvite = null;
                _showPage('lobbyFriendlyMain');
                var inp = _lrEl('lobbyJoinInput');
                if (inp && code) { inp.value = code; _lrCodePaint(); }
                if (code) window.lobbyJoinRoom();
            };

            /* the friendly door's 5 code boxes: one hidden input under five boxes that show its letters */
            function _lrCodePaint() {
                var inp = _lrEl('lobbyJoinInput'), wrap = _lrEl('lobbyJoinCode');
                if (!inp || !wrap) return;
                var v = String(inp.value || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
                if (inp.value !== v) inp.value = v;
                var boxes = wrap.querySelectorAll('span');
                for (var i = 0; i < boxes.length; i++) { boxes[i].textContent = v.charAt(i) || ''; boxes[i].classList.toggle('is-cur', i === Math.min(v.length, 4)); }
                wrap.classList.remove('is-bad');
            }
            (function _lrCodeWire() {
                var wire = function () {
                    var inp = _lrEl('lobbyJoinInput'), wrap = _lrEl('lobbyJoinCode');
                    if (!inp || !wrap || inp._lrWired) return;
                    inp._lrWired = true;
                    inp.addEventListener('input', _lrCodePaint);
                    inp.addEventListener('focus', function () { wrap.classList.add('is-focus'); _lrCodePaint(); });
                    inp.addEventListener('blur', function () { wrap.classList.remove('is-focus'); });
                    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); inp.blur(); } });
                };
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
            })();

            /* the online line on the hub and on Quick Play: "N players online · N searching" */
            window._lrPaintOnline = function () {
                var n = window._ewOnlineCount | 0, s = window._ewSearchCount | 0;
                var txt = n ? (n + (n === 1 ? ' player online' : ' players online') + ' · ' + s + ' searching') : '';
                var hub = _lrEl('playHubOnline');
                if (hub) { var sp = hub.querySelector('span'); if (sp) sp.textContent = txt; hub.style.display = txt ? '' : 'none'; }
                var q = _lrEl('lobbyQueueOnline');
                if (q) q.textContent = n ? (n + (n === 1 ? ' player online' : ' players online')) : 'Players online';
            };

            /* THE NAME PLATE (the hub): the name your opponent sees, with CHANGE (the profile's own rename rule, profile.js) */
            window._lrPaintNamePlate = function (editing) {
                var host = _lrEl('playHubName');
                if (!host) return;
                var name = _lrProfileName(), dflt = /^Player\d*$/.test(name);
                if (!editing) {
                    host.innerHTML = '<div class="sq-strip lr-nameplate' + (dflt ? ' is-default' : '') + '"><div class="sq-strip-text"><span class="sq-strip-k">'
                        + (dflt ? 'Pick a name · your opponent sees it' : 'Your name · shown to your opponent') + '</span><b>' + _rrEsc(name) + '</b></div>'
                        + '<button class="sq-strip-change" onclick="window._lrPaintNamePlate(true)">Change</button></div>';
                    return;
                }
                host.innerHTML = '<div class="sq-strip lr-nameplate is-edit"><div class="sq-strip-text"><span class="sq-strip-k">Your name · 2-16 letters, numbers or _</span>'
                    + '<input id="lrNameInput" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="' + _rrEsc(dflt ? '' : name) + '" aria-label="Your name">'
                    + '<span class="lr-name-err" id="lrNameErr"></span></div>'
                    + '<div class="lr-name-btns"><button class="sq-strip-change lr-name-cancel" onclick="window._lrPaintNamePlate(false)">Cancel</button>'
                    + '<button class="sq-strip-change lr-name-save" onclick="window._lrNameSave()">Save</button></div></div>';
                var inp = _lrEl('lrNameInput');
                if (inp) {
                    inp.addEventListener('keydown', function (e) {
                        e.stopPropagation();
                        if (e.key === 'Enter') { e.preventDefault(); window._lrNameSave(); }
                        else if (e.key === 'Escape') { e.preventDefault(); window._lrPaintNamePlate(false); }
                    });
                    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 30);
                }
                try { if (typeof playSfx === 'function') playSfx('uiCursorMove'); } catch (e) {}
            };
            window._lrNameSave = function () {
                var inp = _lrEl('lrNameInput'), err = _lrEl('lrNameErr');
                var v = inp ? String(inp.value || '').trim() : '';
                var PS = window.ProfileSystem;
                if (!PS || !PS.isValidUsername || !PS.isValidUsername(v)) {
                    if (err) err.textContent = '2 to 16 letters, numbers or _ (no spaces).';
                    try { if (typeof playSfx === 'function') playSfx('uiError'); } catch (e) {}
                    return;
                }
                try {
                    var idx = PS.getActiveProfileIndex(), p = idx != null ? PS.loadProfile(idx) : null;
                    if (p) { p.username = v; PS.saveProfile(idx, p); window._profileNeedsRename = false; }
                } catch (e) { console.warn('[LOBBY] rename failed', e); }
                try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                window._lrPaintNamePlate(false);
            };

            window.lobbyPlayOffline = function() {
                NET.online = false;
                NET.myPlayer = 1;
                if (window._gameState) window._gameState.builderSelectedPlayer = 1;

                if (window._lobbyBack) window._lobbyBack();
            };

            window.lobbyBackToPlayHub = function() {
                _lrReset();   // THE ROOM: before the socket drops (its disconnect must not read as a lost room)

                if (_queueTimerInterval) {
                    clearInterval(_queueTimerInterval);
                    _queueTimerInterval = null;
                }
                _inQueue = false;
                if (NET.socket) {
                    NET.socket.emit('queue-leave');
                    NET.socket.disconnect();
                    NET.socket = null;
                }
                /* Leaving the online lobby ends the online session entirely —
                   without these two the guest identity (online=true,
                   myPlayer=2) survived into the next local match: the human
                   was viewed as P2 and built the CPU's team. */
                NET.online = false;
                NET.myPlayer = 1;
                if (window._gameState) window._gameState.builderSelectedPlayer = 1;
                NET.role = null;
                NET.roomCode = null;
                NET.connected = false;
                NET.ranked = false;
                NET.matchMapModeId = null;
                NET.matchTeamSize = null;
                NET.matchRankedMode = null;
                NET.rejoinToken = null;
                NET._bootRejoin = false;
                NET._squadKept = false;
                try { sessionStorage.removeItem('ew_rejoinMap'); sessionStorage.removeItem('ew_rejoinSquad'); sessionStorage.removeItem('ew_hostSave'); } catch (e) {}
                NET._hostRestoring = false;
                NET.friendlyConfig = null;
                NET._roomDemo = undefined;   // THE DEMO: the last room's switch never follows the seat out
                NET._squad = null;   // THE SQUAD DESK: the lobby's copy (window._ewSquad stays for the next queue)
                if (window._ewReadyRoomClose) window._ewReadyRoomClose(true);
                window._ewResetOnlineMatchFlags(true);   // THE NEXT ROOM: every per-match flag, the arena waits included
                try {
                    sessionStorage.removeItem('ew_rejoinToken');
                    sessionStorage.removeItem('ew_rejoinRoom');
                    sessionStorage.removeItem('ew_rejoinRole');
                } catch(e) {}

                /* D.O.O.R. HQ (plan D7): the dispatch desk is where the
                   lobby was answered from — go back to it, else the hub. */
                if (typeof window._hqReturnOrMenu === 'function') window._hqReturnOrMenu('playHubPage');
                else if (window._showTitlePage) window._showTitlePage('playHubPage');
                else if (window._lobbyBack) window._lobbyBack();
            };

            window.lobbyBackToMain = window.lobbyBackToPlayHub;

            window.lobbyBackToFriendlyMain = function() {
                _lrReset();   // THE ROOM: LEAVE ROOM — the server frees the seat (a guest) or closes the room (the host)
                if (NET.socket) {
                    var _sock = NET.socket;
                    NET.socket = null;
                    _sock.disconnect();
                }
                NET.role = null;
                NET.roomCode = null;
                NET.connected = false;
                /* Session over (socket dropped) — retire the guest seat too,
                   see lobbyBackToPlayHub. */
                NET.online = false;
                NET.myPlayer = 1;
                NET.friendlyConfig = null;
                NET._roomDemo = undefined;
                if (window._gameState) window._gameState.builderSelectedPlayer = 1;
                var _code = document.getElementById('lobbyRoomCode'); if (_code) _code.textContent = '-----';
                _setStatus('lobbyCreateStatus', '', '');
                _setStatus('lobbyJoinStatus', '', '');
                _showPage('lobbyFriendlyMain');
            };

            function _friendlyGetConfig() {
                /* THE DEMO (2026-11-10): the host's Demo switch decides for the room — it rides the config, the guest reads it
                   as NET._roomDemo (data.js demoModeOn) */
                return { mode: _friendlyMode, mapId: _friendlyMapId, teamSize: _friendlySize, rounds: _friendlyRounds,
                         demo: (typeof demoModeOn === 'function') ? !!demoModeOn() : false,
                         /* THE ROOM: what the host picked (Random stays Random on the guest's screen; the drawn mapId is not shown) */
                         mapChoice: _friendlyMapChoice, boardChoice: _friendlyBoardChoice };
            }

            function _friendlyEmitConfig() {
                if (NET.socket && NET.role === 'host') {
                    var cfg = _friendlyGetConfig();
                    NET.socket.emit('friendly-config', cfg);
                    /* THE ARENAS ONLINE (2026-10-07, mondo: "the friendly matches with a room code are still using the voxel
                       maps"): the host surveyed its room only once both squads were in, the guest as soon as the config came —
                       a slow seat ran past the launch wait and fought on the bare baked board. The host starts with the draw. */
                    if (cfg.mapId && typeof window._ewOnlineArenaPrep === 'function') { try { window._ewOnlineArenaPrep(cfg.mapId); } catch (e) {} }
                }
                try { _lrRender(); } catch (e) {}   // THE ROOM: the host's own rules window (goal line, teams, rounds note)
            }

            function _friendlyGetCompatibleMaps(mode, size) {
                var mpMode = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[mode] : null;
                var compat = mpMode ? mpMode.compatibleMaps : [];
                /* THE ONLINE PVP POOL (2026-10-06): an online room only ever deals the 12×12 arenas (data.js hqArenaPvpPool) — never
                   a full launch map, an area part's Δ, a facility or a site still on its old voxel Δ. Clash keeps its own stage. */
                if (mode === 'clash') compat = ['clash_stage'];   // THE CLASH TEMPLE (2026-10-20): online plays the stage, never the voxel Temple kept for VS CPU
                if (mode !== 'clash' && typeof window.hqArenaPvpPool === 'function') {
                    var pool = window.hqArenaPvpPool();
                    if (pool && pool.length) {
                        var inMode = pool.filter(function (id) { return compat.indexOf(id) >= 0; });
                        compat = inMode.length ? inMode : pool.slice();
                    }
                }
                var results = [];
                if (typeof GAME_MODES === 'undefined') return results;
                for (var i = 0; i < compat.length; i++) {
                    var gm = GAME_MODES[compat[i]];
                    if (gm && gm.teamSize === size) {
                        results.push({ id: compat[i], label: gm.label || compat[i], desc: gm.desc || '' });
                    }
                }

                if (results.length === 0) {
                    for (var j = 0; j < compat.length; j++) {
                        var gm2 = GAME_MODES[compat[j]];
                        if (gm2 && gm2.teamSize >= size) {
                            results.push({ id: compat[j], label: gm2.label || compat[j], desc: gm2.desc || '' });
                        }
                    }
                }
                return results;
            }

            /* THE SQUAD DESK (2026-09-30, the user: "dont let players select a map for online PvP, it should just be random so
               that it is fair"): the host's room draws its map at random from the mode's compatible boards (again on a mode
               change); the card only says RANDOM. The drawn id rides friendly-config as before, so both seats build the same
               board. Online is 4v4 — the squad was picked before the lobby. */
            /* THE ARENA SIZES (2026-10-17, mondo: "add 9x9, 10x10, and 11x11 maps ... an option to play 5v5"): the room's team size is
               the host's squad (always 5 since 12-24, map.js SQ_DEPLOY) — 5v5 deals the 9×9 / 11×11 arenas, 4v4 the
               10×10 / 12×12 ones (data.js hqArenaPvpPool, by GAME_MODES teamSize). The MAP list names each site once and the BOARD
               SIZE list picks its cut; either may stay Random. A guest whose squad is short of the room's size cannot lock in
               (_ewSquadAutoLock says so). Clash stays 4v4 on its stage. */
            var _friendlyMapChoice = '';    // a site id ('' = Random)
            var _friendlyBoardChoice = 0;   // a board side (0 = Random)
            function _friendlySquadTeam() {
                var sq = window._ewSquad;
                return (sq && sq.mode === 'online' && Array.isArray(sq.slots) && sq.slots.length >= 5) ? 5 : 4;
            }
            function _friendlySiteOf(id) { return (typeof window.hqSiteId === 'function') ? window.hqSiteId(id) : String(id || '').replace(/_delta$/, ''); }
            function _friendlyBoardOf(id) { var g = (typeof GAME_MODES !== 'undefined') ? GAME_MODES[id] : null; return g ? (g.boardWidth || g.boardSize || 0) : 0; }
            function _friendlySiteLabel(id) {
                var site = _friendlySiteOf(id);
                var g = (typeof GAME_MODES !== 'undefined') ? (GAME_MODES[site + '_delta'] || GAME_MODES[id]) : null;
                return String((g && g.label) || id).replace(/\s+\d+×\d+$/, '');
            }
            function _friendlyCandidates(maps) {
                var c = maps.filter(function (m) { return (!_friendlyMapChoice || _friendlySiteOf(m.id) === _friendlyMapChoice) && (!_friendlyBoardChoice || _friendlyBoardOf(m.id) === _friendlyBoardChoice); });
                if (!c.length) c = maps.filter(function (m) { return !_friendlyMapChoice || _friendlySiteOf(m.id) === _friendlyMapChoice; });
                return c.length ? c : maps;
            }
            function _friendlyDrawMap() {
                var mpMode = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[_friendlyMode] : null;
                _friendlySize = (mpMode && mpMode.isClash) ? 4 : _friendlySquadTeam();
                var c = _friendlyCandidates(_friendlyGetCompatibleMaps(_friendlyMode, _friendlySize));
                if (c.length) _friendlyMapId = c[Math.floor(Math.random() * c.length)].id;
            }

            /* THE MAP PICK (2026-10-07, mondo: "let me select the map for a friendly match"): the host's room card lists the
               room's arenas under RANDOM. RANDOM (the default) still draws one; a picked arena rides friendly-config like the
               draw did, so both seats build the same board. Quick Play stays random. */
            function _friendlyFillSelect(sel, opts, value) {
                if (!sel) return;
                sel.innerHTML = '';
                opts.forEach(function (o) { var opt = document.createElement('option'); opt.value = String(o.value); opt.textContent = o.label; sel.appendChild(opt); });
                sel.value = String(value);
            }
            function _friendlyRefreshMaps() {
                var mpMode = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[_friendlyMode] : null;
                _friendlySize = (mpMode && mpMode.isClash) ? 4 : _friendlySquadTeam();
                var maps = _friendlyGetCompatibleMaps(_friendlyMode, _friendlySize);
                var sites = {}, boards = {};
                maps.forEach(function (m) { sites[_friendlySiteOf(m.id)] = _friendlySiteLabel(m.id); boards[_friendlyBoardOf(m.id)] = true; });
                if (_friendlyMapChoice && !sites[_friendlyMapChoice]) _friendlyMapChoice = '';
                if (_friendlyBoardChoice && !boards[_friendlyBoardChoice]) _friendlyBoardChoice = 0;
                _friendlyDrawMap();
                /* the sizes the picked site has (every size of the team when the site is Random); the sites that have the picked size */
                var siteBoards = {};
                maps.forEach(function (m) { if (!_friendlyMapChoice || _friendlySiteOf(m.id) === _friendlyMapChoice) siteBoards[_friendlyBoardOf(m.id)] = true; });
                var siteOpts = [{ value: '', label: 'Random' }];
                Object.keys(sites).filter(function (k) { return !_friendlyBoardChoice || maps.some(function (m) { return _friendlySiteOf(m.id) === k && _friendlyBoardOf(m.id) === _friendlyBoardChoice; }); })
                    .sort(function (a, b) { return String(sites[a]).localeCompare(String(sites[b])); })
                    .forEach(function (k) { siteOpts.push({ value: k, label: sites[k] }); });
                var boardOpts = [{ value: 0, label: 'Random' }];
                Object.keys(siteBoards).map(Number).filter(Boolean).sort(function (a, b) { return b - a; })
                    .forEach(function (b) { boardOpts.push({ value: b, label: b + '×' + b + ' · ' + _friendlySize + 'v' + _friendlySize }); });
                _friendlyFillSelect(document.getElementById('friendlyMapSelect'), siteOpts, _friendlyMapChoice);
                _friendlyFillSelect(document.getElementById('friendlyBoardSelect'), boardOpts, _friendlyBoardChoice);
            }

            function _friendlyConfigLabel() {
                var modeLbl = _friendlyMode.charAt(0).toUpperCase() + _friendlyMode.slice(1);
                var mpMode = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[_friendlyMode] : null;
                if (mpMode && mpMode.label) modeLbl = mpMode.label;
                var mapLbl = _friendlyMapId;
                var gm = (typeof GAME_MODES !== 'undefined') ? GAME_MODES[_friendlyMapId] : null;
                if (gm && gm.label) mapLbl = gm.label;
                return modeLbl + ' on ' + mapLbl + ', ' + _friendlySize + 'v' + _friendlySize + ', ' + _friendlyRounds + ' rounds';
            }

            window.friendlySetMode = function(mode) {
                _friendlyMode = mode;
                var btns = document.querySelectorAll('#friendlyModeChips .ranked-size-btn');
                btns.forEach(function(b) { b.classList.toggle('active', b.getAttribute('data-mode') === mode); });

                var mpMode = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[mode] : null;
                if (mpMode && mpMode.roundLimit) {
                    _friendlyRounds = mpMode.roundLimit;
                    var rd = document.getElementById('friendlyRoundDisplay');
                    if (rd) rd.textContent = _friendlyRounds;
                }
                /* Clash is locked to 4v4 on its fixed stage with no round
                   limit — fight to the wipeout. */
                if (mpMode && mpMode.isClash) {
                    _friendlySize = 4;
                    var sbtns = document.querySelectorAll('#friendlySizeChips .ranked-size-btn');
                    sbtns.forEach(function(b) { b.classList.toggle('active', parseInt(b.getAttribute('data-size')) === 4); });
                    _friendlyRounds = 0;
                    var rd2 = document.getElementById('friendlyRoundDisplay');
                    if (rd2) rd2.textContent = '∞';
                }
                _friendlyRefreshMaps();
                _friendlyEmitConfig();
            };

            window.friendlySetSize = function(size) {
                // Clash is 4v4 only.
                if (size !== 4 && typeof MULTIPLAYER_MODES !== 'undefined'
                    && MULTIPLAYER_MODES[_friendlyMode] && MULTIPLAYER_MODES[_friendlyMode].isClash) return;
                _friendlySize = size;
                var btns = document.querySelectorAll('#friendlySizeChips .ranked-size-btn');
                btns.forEach(function(b) { b.classList.toggle('active', parseInt(b.getAttribute('data-size')) === size); });
                _friendlyRefreshMaps();
                _friendlyEmitConfig();
            };

            window.friendlySetMap = function(siteId) {
                _friendlyMapChoice = siteId || '';   // '' = Random (THE MAP PICK) — a site; the BOARD SIZE list picks its cut
                _friendlyRefreshMaps();
                _friendlyEmitConfig();
            };
            window.friendlySetBoard = function(side) {
                _friendlyBoardChoice = parseInt(side, 10) || 0;   // 0 = Random (THE ARENA SIZES)
                _friendlyRefreshMaps();
                _friendlyEmitConfig();
            };

            window.friendlyStepRounds = function(delta) {
                // Clash has no round limit — the stepper is inert.
                if (typeof MULTIPLAYER_MODES !== 'undefined'
                    && MULTIPLAYER_MODES[_friendlyMode] && MULTIPLAYER_MODES[_friendlyMode].isClash) return;
                _friendlyRounds = Math.max(5, Math.min(99, _friendlyRounds + delta));
                var rd = document.getElementById('friendlyRoundDisplay');
                if (rd) rd.textContent = _friendlyRounds;
                _friendlyEmitConfig();
            };

            var _queueMode = 'arena';

            /* THE ROOM (PvP demo lobby): Quick Play in two windows — YOUR SQUAD (the search radar under it) and SEARCH FOR (the
               mode chips and that mode's rules) — with BACK / CANCEL SEARCH (BACK) and SEARCH (CONFIRM) in the footer */
            var _queueModeSince = 0;
            function _lrQueueFoot(text, bad) {
                var f = document.getElementById('lobbyQueueFoot');
                if (f) { f.className = 'lr-status' + (bad ? ' is-bad' : ''); f.textContent = text || ''; }
            }
            function _lrQueueRules() {
                var mode = _queueMode, clash = _lrIsClash(mode);
                var ts = clash ? 4 : _friendlySquadTeam();
                var set = function (id, v) { var e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
                set('lobbyQueueGoal', _lrModeGoal(mode));
                set('lobbyQueueMapNote', clash ? 'The Clash stage' : (ts === 5 ? 'One of the 11×11 / 9×9 arenas' : 'One of the 12×12 / 10×10 arenas'));
                set('lobbyQueueTeams', ts + 'v' + ts);
                set('lobbyQueueRounds', clash ? '∞ · fight to the wipeout' : _lrRounds(mode, 0));
                var sq = window._ewSquad, n = (sq && Array.isArray(sq.slots)) ? sq.slots.length : 0;
                set('lobbyQueueSquadN', n ? n + (n === 1 ? ' vessel' : ' vessels') : '');
                set('lobbyQueueRulesK', _inQueue ? 'Searching…' : 'Pick a mode');
            }
            function _lrQueueAlone(elapsedSince) {
                var key = _queueTeamSize + ':' + _queueMode;
                var counts = window._ewQueueCounts || {};
                var others = Math.max(0, (counts[key] | 0) - 1);
                var alone = _inQueue && elapsedSince >= 45 && others === 0;
                var a = document.getElementById('lobbyQueueAlone'), act = document.getElementById('lobbyQueueAloneAct');
                if (a) {
                    if (alone) {
                        var n = window._ewOnlineCount | 0;
                        var html = '<b>Nobody else is searching ' + _rrEsc(_rrLabelMode(_queueMode)) + ' ' + _queueTeamSize + 'v' + _queueTeamSize + ' right now.</b><br>Keep searching, try another mode, or play a friend.'
                            + (n > 1 ? '<br>' + n + ' players online.' : '');
                        if (a.innerHTML !== html) a.innerHTML = html;
                    }
                    a.style.display = alone ? '' : 'none';
                }
                if (act) act.style.display = alone ? '' : 'none';
            }
            function _lrQueueSeat() { return _lrMySeat(); }

            window.lobbyShowQuickPlay = function() {
                _showPage('lobbyQuickPlay');
                /* THE SQUAD DESK (2026-09-30): the squad picked on the way in; online queues are 4v4 — or 5v5 (THE ARENA SIZES,
                   2026-10-17: a squad deployed 5v5 queues for the 9×9 / 11×11 arenas; server.js matches it only with another 5v5) */
                _queueTeamSize = _lrIsClash(_queueMode) ? 4 : _friendlySquadTeam();
                var sqHost = document.getElementById('lobbyQueueSquad');
                if (sqHost && typeof window._sqStripHtml === 'function') sqHost.innerHTML = window._sqStripHtml(window._ewSquad, { change: true });

                var elo = 1200;
                try {
                    var prof = window.ProfileSystem && window.ProfileSystem.getActiveProfile();
                    if (prof && typeof prof.elo === 'number') elo = prof.elo;
                } catch(e) {}
                var eloEl = document.getElementById('lobbyQueueElo');
                if (eloEl) eloEl.textContent = 'ELO ' + elo;

                var startBtn = document.getElementById('lobbyQueueStartBtn');
                var searchDiv = document.getElementById('lobbyQueueSearching');
                var backBtn = document.getElementById('lobbyRankedBackBtn');
                var cancelBtn = document.getElementById('lobbyQueueCancelBtn');
                var idle = document.getElementById('lobbyQueueIdle');
                if (startBtn) { startBtn.style.display = ''; startBtn.disabled = false; }
                if (searchDiv) { searchDiv.style.display = 'none'; searchDiv.classList.remove('is-found'); }
                if (backBtn) backBtn.style.display = '';
                if (cancelBtn) cancelBtn.style.display = 'none';
                if (idle) idle.style.display = '';
                _inQueue = false;
                _lrQueueFoot('', false);
                _lrQueueAlone(0);
                _lrQueueRules();
                try { window._lrPaintOnline(); } catch (e) {}
            };

            window.lobbySetQueueMode = function(mode) {
                if (!_LR_KEYS[mode]) return;
                var was = _queueMode;
                _queueMode = mode;
                var btns = document.querySelectorAll('#lobbyQueueModes .ranked-size-btn');
                btns.forEach(function(b) {
                    b.classList.toggle('active', b.getAttribute('data-mode') === mode);
                });
                // Clash queues are 4v4 only; the other modes queue at the squad's size.
                _queueTeamSize = _lrIsClash(mode) ? 4 : _friendlySquadTeam();
                _lrQueueRules();
                /* THE ROOM: a mode switch mid-search searches the new mode (the server's queue-join leaves the old queue) */
                if (_inQueue && was !== mode && NET.socket && NET.socket.connected) {
                    _queueModeSince = Date.now();
                    NET.socket.emit('queue-join', _lrQueueJoinData());
                    _setStatus('lobbyQueueStatus', 'Searching for ' + (/^[aeiou]/i.test(_rrLabelMode(mode)) ? 'an ' : 'a ') + _rrLabelMode(mode) + ' opponent…', 'waiting');
                    _lrQueueAlone(0);
                    try { if (typeof playSfx === 'function') playSfx('uiCursorMove'); } catch (e) {}
                }
            };
            window.lobbyQueueToFriendly = function () {
                window.lobbyLeaveQueue();
                if (NET.socket) { var _s = NET.socket; NET.socket = null; try { _s.disconnect(); } catch (e) {} }
                if (typeof window._goToFriendlyMatch === 'function') window._goToFriendlyMatch();
                else _showPage('lobbyFriendlyMain');
            };

            window.lobbyCreateRoom = function() {
                if (NET.role === 'host' && NET.roomCode && _lr.st) return;   // already in a room
                _lrDropStaleSession();
                _setStatus('lobbyCreateStatus', 'Making the room…', 'waiting');
                _connectSocket(function() {
                    var _username = _lrProfileName();
                    /* THE ROOM: the seat (name + squad faces) rides the create, the room opens on the host's rules */
                    NET.socket.emit('create-room', { username: _username, seat: _lrMySeat() }, function(resp) {
                        if (resp.error) {
                            _setStatus('lobbyCreateStatus', resp.error, 'error');
                            return;
                        }
                        _setStatus('lobbyCreateStatus', '', '');
                        NET.role = 'host';
                        NET.myPlayer = 1;
                        NET.roomCode = resp.code;
                        if (resp.rejoinToken) NET.rejoinToken = resp.rejoinToken;
                        document.getElementById('lobbyRoomCode').textContent = resp.code;
                        /* the host's controls show the room's current rules (a second room keeps the last one's picks) */
                        document.querySelectorAll('#friendlyModeChips .ranked-size-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-mode') === _friendlyMode); });
                        var _rd = document.getElementById('friendlyRoundDisplay'); if (_rd) _rd.textContent = _lrIsClash(_friendlyMode) ? '∞' : _friendlyRounds;
                        _friendlyRefreshMaps();
                        _lrShow({ code: resp.code, ranked: false, live: true, seats: { host: Object.assign({}, _lrMySeat()), guest: null },
                                  ready: { host: false, guest: false }, config: null, goIn: 0 });
                        _friendlyEmitConfig();   // the drawn map is on the room before the guest joins
                    });
                });
            };

            /* THE ROOM: Create and Join share one Friendly screen; JOIN ROOM focuses the code boxes */
            window.lobbyShowJoin = function() {
                _showPage('lobbyFriendlyMain');
                setTimeout(function() {
                    var i = document.getElementById('lobbyJoinInput'); if (i) i.focus();
                }, 100);
            };

            window.lobbyJoinRoom = function() {
                var code = (document.getElementById('lobbyJoinInput').value || '').toUpperCase().trim();
                if (code.length !== 5) {
                    _setStatus('lobbyJoinStatus', 'The code is 5 letters.', 'error');
                    var _wb = document.getElementById('lobbyJoinCode'); if (_wb) _wb.classList.add('is-bad');
                    return;
                }
                _lrDropStaleSession();
                _setStatus('lobbyJoinStatus', 'Connecting…', 'waiting');
                _connectSocket(function() {
                    var _username = _lrProfileName();
                    NET.socket.emit('join-room', { code: code, username: _username, seat: _lrMySeat() }, function(resp) {
                        if (resp.error) {
                            _setStatus('lobbyJoinStatus', resp.error === 'Room not found.' ? 'No room with the code ' + code + '. Check it with your friend.' : resp.error, 'error');
                            var _w = document.getElementById('lobbyJoinCode'); if (_w) _w.classList.add('is-bad');
                            try { if (typeof playSfx === 'function') playSfx('uiError'); } catch (e) {}
                            return;
                        }
                        _setStatus('lobbyJoinStatus', '', '');
                        NET.role = 'guest';
                        NET.myPlayer = 2;
                        NET.roomCode = code;
                        if (resp.rejoinToken) NET.rejoinToken = resp.rejoinToken;
                        /* THE ROOM: straight into the room; the match waits for both READY lamps */
                        if (resp.lobby) _lrShow(resp.lobby);
                    });
                });
            };

            document.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' && document.activeElement === document.getElementById('lobbyJoinInput')) lobbyJoinRoom();
            });

            window.lobbyShowRankedQueue = window.lobbyShowQuickPlay;

            window.lobbySetQueueSize = function(size) {
                // Clash is locked to 4v4.
                if (size !== 4 && _queueMode === 'clash') return;
                _queueTeamSize = size;
                var btns = document.querySelectorAll('.ranked-size-btn[data-size]');
                btns.forEach(function(b) {
                    b.classList.toggle('active', parseInt(b.getAttribute('data-size')) === size);
                });
            };

            function _lrQueueJoinData() {
                var elo = 1200;
                try {
                    var prof = window.ProfileSystem && window.ProfileSystem.getActiveProfile();
                    if (prof && typeof prof.elo === 'number') elo = prof.elo;
                } catch(e) {}
                return { teamSize: _queueTeamSize, username: _lrProfileName(), elo: elo, rankedMode: _queueMode,
                         seat: _lrQueueSeat() };   // THE ROOM: the name + squad the VS screen shows the opponent
            }

            window.lobbyJoinQueue = function() {
                if (_inQueue) return;
                _lrDropStaleSession();
                _inQueue = true;

                var startBtn = document.getElementById('lobbyQueueStartBtn');
                var searchDiv = document.getElementById('lobbyQueueSearching');
                var backBtn = document.getElementById('lobbyRankedBackBtn');
                var cancelBtn = document.getElementById('lobbyQueueCancelBtn');
                var idle = document.getElementById('lobbyQueueIdle');
                if (startBtn) startBtn.style.display = 'none';
                if (searchDiv) { searchDiv.style.display = 'flex'; searchDiv.classList.remove('is-found'); }
                if (backBtn) backBtn.style.display = 'none';
                if (cancelBtn) cancelBtn.style.display = '';
                if (idle) idle.style.display = 'none';
                _lrQueueFoot('', false);
                _lrQueueRules();
                var _ml = _rrLabelMode(_queueMode);
                _setStatus('lobbyQueueStatus', 'Searching for ' + (/^[aeiou]/i.test(_ml) ? 'an ' : 'a ') + _ml + ' opponent…', 'waiting');

                _queueStartTime = Date.now();
                _queueModeSince = _queueStartTime;
                if (_queueTimerInterval) clearInterval(_queueTimerInterval);
                var timerEl0 = document.getElementById('lobbyQueueTimer');
                if (timerEl0) timerEl0.textContent = '0:00';
                _lrQueueAlone(0);
                _queueTimerInterval = setInterval(function() {
                    var elapsed = Math.floor((Date.now() - _queueStartTime) / 1000);
                    var min = Math.floor(elapsed / 60);
                    var sec = elapsed % 60;
                    var timerEl = document.getElementById('lobbyQueueTimer');
                    if (timerEl) timerEl.textContent = min + ':' + (sec < 10 ? '0' : '') + sec;
                    _lrQueueAlone(Math.floor((Date.now() - _queueModeSince) / 1000));   // THE ROOM: say so when nobody else is in this queue
                }, 1000);

                _connectSocket(function() {

                    var PS = window.ProfileSystem;
                    if (PS && PS.hasServerAccount && PS.hasServerAccount()) {
                        PS.serverAuthenticateSocket().then(function(authResult) {
                            if (authResult && authResult.ok && authResult.data) {

                                console.log('[MM] Socket authenticated, server ELO:', authResult.data.elo);
                            }
                        }).catch(function() {  });
                    }

                    /* a reconnect re-runs this: only while still searching */
                    if (!_inQueue) return;
                    NET.socket.emit('queue-join', _lrQueueJoinData());
                });
            };

            window.lobbyLeaveQueue = function() {
                _inQueue = false;
                if (_queueTimerInterval) {
                    clearInterval(_queueTimerInterval);
                    _queueTimerInterval = null;
                }
                if (NET.socket) {
                    NET.socket.emit('queue-leave');
                }

                lobbyShowQuickPlay();
            };

            /* THE ROOM: the lobby's pages. Quick Play, Friendly and the Room are windows over the whole page (.lobby-room);
               the old centred card (.lobby-inner) holds only the "Both Players Joined" beat */
            var _LOBBY_PAGES = ['lobbyQuickPlay', 'lobbyFriendlyMain', 'lobbyHosting', 'lobbyJoining', 'lobbyConnected'];
            function _showPage(id) {
                var wide = false;
                _LOBBY_PAGES.forEach(function(p) {
                    var el = document.getElementById(p);
                    if (!el) return;
                    var room = el.classList.contains('lobby-room');
                    el.style.display = p === id ? (room ? 'flex' : 'block') : 'none';
                    if (p === id && room) wide = true;
                });
                var page = document.getElementById('lobbyPage');
                if (page) page.classList.toggle('lr-on', wide);
                if (id === 'lobbyFriendlyMain') { try { _lrCodePaint(); } catch (e) {} }
            }
            window._lobbyShowPage = _showPage;

            function _setStatus(elId, text, type) {
                var el = document.getElementById(elId);
                if (el) {
                    el.textContent = text;
                    el.className = 'lobby-status' + (type ? ' ' + type : '');
                }
            }

            var _reconnectTimer = null;
            var _reconnectOverlay = null;
            var _recoveryPoll = null;
            var _recoveryAttempt = 0;

            /* Non-blocking reconnect banner (was a full-screen blackout that
               hid the board and blocked all input for up to 90s). The board
               stays visible — you can review the field while you wait — and
               the local shot clock pauses so nobody loses a turn to a
               disconnect. Same function names/call sites as the old overlay. */
            function _showReconnectOverlay(oppLabel, seconds) {
                _hideReconnectOverlay(true);
                NET._recovering = true;
                if (window._gameState) window._gameState._repeatQueue = null;
                if (typeof window._pauseShotClock === 'function') window._pauseShotClock('reconnect');
                var isSelf = oppLabel === 'You' || oppLabel === 'Reconnecting';
                var msg = oppLabel === 'Restoring match' ? 'Connected — restoring your match…' : isSelf
                    ? '⚠️ Connection lost — reconnecting…'
                    : '⚠️ ' + oppLabel + ' disconnected — waiting for reconnect…';
                if (!document.getElementById('ewReconnectPulseStyle')) {
                    var st = document.createElement('style');
                    st.id = 'ewReconnectPulseStyle';
                    st.textContent = '@keyframes ewReconnectPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.35;transform:scale(0.7)}}';
                    document.head.appendChild(st);
                }
                var banner = document.createElement('div');
                banner.id = 'reconnectOverlay';
                banner.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:10px;padding:9px 18px;border-radius:20px;background:rgba(12,9,16,0.92);border:1px solid rgba(255,184,77,0.55);box-shadow:0 6px 24px rgba(0,0,0,0.55);font-family:DotGothic16,monospace;color:#fff;pointer-events:none;max-width:min(92vw,560px);';
                banner.innerHTML =
                    '<span style="display:inline-block;flex:0 0 auto;width:9px;height:9px;border-radius:50%;background:#ffb84d;animation:ewReconnectPulse 1s ease-in-out infinite;"></span>' +
                    '<span style="font-size:0.95rem;">' + msg + '</span>' +
                    '<span id="reconnectCountdown" style="font-size:1.05rem;color:#dc3c82;font-weight:bold;min-width:36px;text-align:right;">' + seconds + 's</span>';
                document.body.appendChild(banner);
                _reconnectOverlay = banner;
                /* the count runs off a DEADLINE, not a tick counter (PvP playtest 2026-11-09 B3: a page busy
                   booting skipped ticks, the count sat at 88-90 for two minutes and even went back up), and
                   the server can move the deadline (opponent-hold) */
                _reconnectDeadline = Date.now() + seconds * 1000;
                _reconnectTimer = setInterval(function() {
                    /* a reloading page's own banner follows the seat its boot keeps holding (index.html THE SEAT HOLD) */
                    var hold = window._ewSeatHold;
                    if (oppLabel === 'Reconnecting' && hold && hold.ok && hold.at)
                        _reconnectDeadline = Math.max(_reconnectDeadline, hold.at + hold.remainingSeconds * 1000);
                    var remaining = Math.ceil((_reconnectDeadline - Date.now()) / 1000);
                    var cd = document.getElementById('reconnectCountdown');
                    if (cd) cd.textContent = Math.max(0, remaining) + 's';
                    /* this page's own seat is still being held (a page just back from a long stall reads the worker's
                       queued answers a moment later): the server's verdict, not this count, ends it */
                    if (isSelf && remaining <= -5 && hold && hold.running && hold.ok && Date.now() - hold.at < 30000) return;
                    if (remaining <= -5) {
                        clearInterval(_reconnectTimer);
                        _reconnectTimer = null;
                        _recoveryFailure('The connection did not recover. Please return to the main menu.');
                    }
                }, 1000);
            }
            var _reconnectDeadline = 0;
            /* moves a live banner's deadline (and, given, its message) — THE SEAT HOLD */
            function _setReconnectDeadline(seconds, msg) {
                if (!_reconnectTimer) return;
                _reconnectDeadline = Date.now() + seconds * 1000;
                var cd = document.getElementById('reconnectCountdown');
                if (cd) cd.textContent = Math.max(0, Math.ceil(seconds)) + 's';
                if (msg && _reconnectOverlay && _reconnectOverlay.children[1]) _reconnectOverlay.children[1].textContent = msg;
            }
            /* the match on this page is decided (a winner, or a draw) — THE RESULT HOLD */
            function _ewPostMatch() {
                var st = window._gameState;
                return !!(st && (st.winner || st._winCondition === 'draw'));
            }
            /* note + tone = the result screen's rematch line (battle.js _vicRematchNote): every button state says in a
               full sentence what is going on (end screens 2026-11-10) */
            function _ewSetRematchBtn(text, disabled, note, tone) {
                var b = document.getElementById('nextMatchBtn');
                if (b) { b.textContent = text; b.disabled = !!disabled; }
                if (note != null && typeof window._vicRematchNote === 'function') window._vicRematchNote(note, tone || '');
            }

            function _hideReconnectOverlay(keepPaused) {
                if (_reconnectTimer) { clearInterval(_reconnectTimer); _reconnectTimer = null; }
                if (_reconnectOverlay) { _reconnectOverlay.remove(); _reconnectOverlay = null; }
                var existing = document.getElementById('reconnectOverlay');
                if (existing) existing.remove();
                if (!keepPaused) {
                    NET._recovering = false;
                    if (_recoveryPoll) clearTimeout(_recoveryPoll);
                    _recoveryPoll = null;
                    NET._recoveryId = null;
                    NET._recoverySnapshot = null;
                    if (typeof window._resumeShotClock === 'function') window._resumeShotClock('reconnect');
                }
            }
            /* Exposed so the main-menu teardown (defined in the wrapper scope
               above this closure) can clear a live banner. */
            window._ewHideReconnectBanner = function() {
                _hideReconnectOverlay();
                NET._recoveryFailed = false;
                _recoveryAttempt++;
                if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false);
            };

            function _recoveryFailure(reason) {
                _hideReconnectOverlay(true);
                if (_recoveryPoll) clearTimeout(_recoveryPoll);
                _recoveryPoll = null;
                NET._recoveryFailed = true;
                NET._recovering = true;
                NET.connected = false;
                NET._wasInMatch = false;
                if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false);
                try { ['ew_rejoinToken', 'ew_rejoinRoom', 'ew_rejoinRole', 'ew_rejoinMap', 'ew_rejoinSquad', 'ew_hostSave'].forEach(function(k) { sessionStorage.removeItem(k); }); } catch (e) {}
                var panel = document.createElement('div');
                panel.id = 'reconnectOverlay';
                /* a PS1 window with a red way out (end screens 2026-11-10: it was a bare strip with the browser's own grey button) */
                panel.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;z-index:99999;padding:16px 22px 18px;' +
                    'background:linear-gradient(180deg,#141a3a,#0a0d22);border:2px solid #d9dceb;box-shadow:0 0 0 2px #05060f,0 12px 34px rgba(0,0,0,0.7);color:#eef1ff;text-align:center;' +
                    "font:13px/1.5 'IBM Plex Mono',monospace;letter-spacing:0.04em;";
                var label = document.createElement('p');
                label.style.cssText = 'margin:0 0 12px;overflow-wrap:anywhere;';
                label.textContent = reason;
                var button = document.createElement('button');
                button.style.cssText = "appearance:none;cursor:pointer;padding:9px 22px;font:700 12px/1 'IBM Plex Mono',monospace;letter-spacing:0.14em;text-transform:uppercase;" +
                    'color:#ffd0ca;background:linear-gradient(180deg,#4a1512,#2a0b09);border:2px solid #e0453a;border-radius:0;';
                button.textContent = 'Return to Main Menu';
                button.onclick = function() { window._ewHideReconnectBanner(); backToMainMenu(); };
                panel.appendChild(label); panel.appendChild(button);
                document.body.appendChild(panel); _reconnectOverlay = panel;
                button.focus();
            }

            /* THE RESTORE WINDOW (online playtest 2026-10-23: a guest dropped on the loading screen, came back within
               seconds, and the match was lost for both — the host was still building the board and had 20 s to answer).
               The same window as server.js beginRecovery's deadline. */
            var RECOVERY_WAIT_S = 60;
            function _beginSnapshotRecovery(data) {
                if (!NET.online || !data || !data.recoveryId || NET._recoveryFailed) return;
                if (NET.matchId && data.matchId !== NET.matchId) return;
                if (NET._completedRecovery === data.recoveryId) return;
                if (NET._recoveryId === data.recoveryId) {
                    if (NET.role === 'host' && NET._recoverySnapshot) NET.socket.emit('recovery-snapshot', NET._recoverySnapshot);
                    return;
                }
                NET._recoverySnapshot = null;
                NET.matchId = data.matchId;
                NET._recoveryId = data.recoveryId;
                NET.connected = false;
                _showReconnectOverlay('Restoring match', RECOVERY_WAIT_S);
                var id = data.recoveryId, attempts = 0, sent = false;
                function poll() {
                    if (!NET.online || NET._recoveryId !== id || NET._recoveryFailed) return;
                    var st = window._gameState;
                    if (NET.role === 'host' && !sent) {
                        if (window._ewDecided(st)) { window._broadcastState(); return; }
                        /* THE HOST'S RELOAD (two-seat check 2026-11-10): the match lives on the host's page, so a host that
                           RELOADED has none to restore. Its fresh page sits in 'setup' with the title screen's default
                           units, which passed the test below: it sent that as the "restored match", the guest laid it over
                           its fight, and both seats sat on a dead board with no message. A page that booted into a rejoin
                           and is not in a battle answers "unavailable", so both seats get the server's own notice (server.js
                           failRecovery: "The host page lost its active match"). */
                        var _bootLost = NET._bootRejoin && !(st && st.phase === 'battle');
                        if (NET._hostRestoring) { /* THE HOST'S RELOAD, RESTORED: its own save is being laid back; answer once it is */ }
                        else if (_bootLost || !st || !Array.isArray(st.units) || !st.units.length || (st.phase !== 'battle' && st.phase !== 'setup')) {
                            NET.socket.emit('recovery-unavailable', { id: id, matchId: NET.matchId });
                        } else if (!st._actionExecuting && !st._walkAnimActive && !st.aiThinking &&
                            (typeof window._ewRecoverySnapshotReady !== 'function' || window._ewRecoverySnapshotReady())) {
                            var snapshot = _serializeState();
                            var _rcUnits = _guestViewFilter(snapshot);   // THE GUEST'S VIEW: fogged enemies masked
                            _guestTrapFilter(snapshot);
                            _packClock(snapshot);
                            NET._recoverySnapshot = { id: id, matchId: NET.matchId,
                                state: JSON.parse(_ewSafeStringify(snapshot)), checksum: _ewStateChecksum(st, _rcUnits) };
                            NET.socket.emit('recovery-snapshot', NET._recoverySnapshot);
                            sent = true;
                        }
                    }
                    if (++attempts >= Math.ceil(RECOVERY_WAIT_S / 0.9)) return _recoveryFailure('The match could not be restored. Please start a new match.');
                    if (attempts % 3 === 0) NET.socket.emit('recovery-retry', { id: id, matchId: NET.matchId });
                    _recoveryPoll = setTimeout(poll, 900);
                }
                poll();
            }

            function _connectSocket(onReady) {
                if (NET.socket && NET.socket.connected) {
                    onReady();
                    return;
                }
                NET.socket = io(window.location.origin, {
                    transports: ['websocket', 'polling']
                });

                var transport = NET.socket, rawEmit = transport.emit, rawOn = transport.on;
                transport.on = function(event, handler) {
                    return rawOn.call(transport, event, function() {
                        if (NET.socket !== transport) return;
                        return handler.apply(transport, arguments);
                    });
                };
                transport.emit = function(event, data) {
                    var args = Array.prototype.slice.call(arguments);
                    if (event === 'relay' || event === 'game-action' || event === 'party-config') {
                        if (!transport.connected) return transport;
                        args[1] = Object.assign({}, data, { matchId: NET.matchId });
                    }
                    return rawEmit.apply(transport, args);
                };

                NET.socket.on('connect', function() {

                    if (NET._wasInMatch && NET.rejoinToken && NET.roomCode) {
                        _emitRejoin(0);
                    } else {
                        onReady();
                    }
                });

                /* THE RESULT HOLD (PvP playtest 2026-11-09 B2): a seat that drops on the result screen keeps its
                   result on the server (server.js POST_MATCH_HOLD_MS). Coming back, a page that still shows the
                   result keeps its own screen; one that reloaded restores it from the server's terminal snapshot.
                   A post-match rejoin that fails never covers the result with "Unable to rejoin": the server may
                   not have seen the old socket die yet, so it retries a few times, then only the rematch is off. */
                function _emitRejoin(tries) {
                        var attempt = ++_recoveryAttempt, rejoinSocket = NET.socket, rejoinRoom = NET.roomCode;
                        NET.socket.emit('rejoin-room', {
                            roomCode: NET.roomCode,
                            rejoinToken: NET.rejoinToken
                        }, function(resp) {
                            if (attempt !== _recoveryAttempt || NET.socket !== rejoinSocket || NET.roomCode !== rejoinRoom || !NET.online) return;
                            /* THE SEAT HOLD: a seat the server refused has nothing left to hold */
                            if (!(resp && resp.ok) && !_ewPostMatch()) { try { if (window._ewSeatHoldStop) window._ewSeatHoldStop(); } catch (e) {} }
                            if (resp && resp.ok) {
                                console.log('[NET] Rejoined room ' + NET.roomCode + ' as ' + resp.role);
                                NET.matchId = resp.matchId;
                                try {
                                    sessionStorage.setItem('ew_rejoinToken', NET.rejoinToken);
                                    sessionStorage.setItem('ew_rejoinRoom', NET.roomCode);
                                    sessionStorage.setItem('ew_rejoinRole', resp.role);
                                } catch (e) {}
                                NET.role = resp.role;
                                NET.myPlayer = resp.myPlayer;
                                NET.connected = false;
                                NET.online = true;
                                if (resp.waitingForOpponent) {
                                    _showReconnectOverlay(resp.role === 'host' ? 'Player 2' : 'Player 1',
                                        resp.remainingSeconds);
                                } else {
                                    _showReconnectOverlay('Restoring match', RECOVERY_WAIT_S);
                                }
                                NET._wasInMatch = false;
                                if (resp.result && _ewPostMatch()) {
                                    /* this page still holds its result screen: keep it (the terminal snapshot is
                                       the GUEST'S fogged view — never laid over the host's own state) */
                                    _hideReconnectOverlay();
                                    NET.connected = true;
                                    NET._rematchState = null;
                                    _ewSetRematchBtn('Request Rematch', false, 'Back in the room. Both players must agree to a rematch.', '');
                                    ewToast('Reconnected.', 2000);
                                    return;
                                }
                                if (resp.result) {
                                    if (_applyRemoteState(resp.result)) {
                                        _hideReconnectOverlay();
                                        if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false);
                                    } else _recoveryFailure('The match ended, but its result could not be restored.');
                                    return;
                                }
                                /* THE HOST'S RELOAD, RESTORED: a host page that booted into this rejoin lays its own save back */
                                if (NET._bootRejoin && resp.role === 'host') { try { _hostRestoreBegin(); } catch (e) { NET._hostRestoring = false; } }
                                ewToast(resp.waitingForOpponent ? 'Connected — waiting for your opponent.' : 'Connected — restoring the match.', 2000);
                            } else {
                                console.log('[NET] Rejoin failed:', resp && resp.error);
                                if (_ewPostMatch()) {
                                    if (tries < 4) {
                                        setTimeout(function() {
                                            if (NET.online && NET.socket === rejoinSocket && rejoinSocket.connected && NET.roomCode === rejoinRoom &&
                                                !NET.connected) _emitRejoin(tries + 1);
                                        }, 5000);
                                        return;
                                    }
                                    NET._wasInMatch = false;
                                    NET.connected = false;
                                    _hideReconnectOverlay();
                                    _ewSetRematchBtn('Room Closed', true, 'The room has closed. No rematch from this room.', 'off');
                                    ewToast('The room has closed — a rematch is no longer possible.', 4000);
                                    return;
                                }
                                ewToast('Failed to rejoin: ' + (resp && resp.error || 'unknown'), 4000);
                                NET._wasInMatch = false;
                                _recoveryFailure('Unable to rejoin this match. Please start a new match.');
                            }
                        });
                }

                NET.socket.on('disconnect', function(reason) {
                    /* THE ROOM: a socket lost while sitting in a room before the start (the server already freed the seat) */
                    if (!NET.online && typeof window._lrOnLost === 'function' && window._lrOnLost()) return;
                    if (NET.online && !NET._recoveryFailed) {
                        _recoveryAttempt++;
                        NET._recoveryId = null;
                        if (_recoveryPoll) clearTimeout(_recoveryPoll);
                        console.log('[NET] Own socket disconnected:', reason);
                        NET.connected = false;
                        NET._wasInMatch = true;
                        if (_ewPostMatch()) {
                            /* the result stays on screen; only the rematch waits for the socket */
                            _ewSetRematchBtn('Reconnecting…', true, 'Connection lost. Reconnecting to the room. Your seat is held for 5 minutes.', 'wait');
                            ewToast('Connection lost — reconnecting…', 3000);
                            return;
                        }
                        _showReconnectOverlay('You', 90);

                    }
                });

                NET.socket.on('connect_error', function(err) {
                    _setStatus('lobbyCreateStatus', 'Connection failed. Is the server running?', 'error');
                    _setStatus('lobbyJoinStatus', 'Connection failed. Is the server running?', 'error');
                    _setStatus('lobbyQueueStatus', 'Connection failed. Is the server running?', 'error');
                });

                NET.socket.on('room-full', function(data) {
                    NET.matchId = data.matchId;
                    /* a FAILED recovery left _recovering latched (state-sync is ignored while it is set); a fresh room
                       clears it (2026-10-21 PvP audit #15). A live recovery (_recoveryFailed false) is untouched. */
                    /* the old room's "could not rejoin" window leaves with it (end screens 2026-11-10: a page reloaded on a
                       closed room kept that window over the whole of its next match and its result screen) */
                    if (NET._recoveryFailed) { NET._recovering = false; _hideReconnectOverlay(true); }
                    NET._recoveryFailed = false;
                    window._ewResetOnlineMatchFlags(false);   // THE NEXT ROOM: a fresh room starts from clean match flags
                    /* THE ROOM: the countdown ran out — the room's screen gives way to the start; the opponent's seat stays for
                       the ready-room card (NET._lobbyOpp) */
                    var _lobbyOppKeep = NET._lobbyOpp;
                    try { if (typeof _lrReset === 'function') _lrReset(); } catch (e) {}
                    NET._lobbyOpp = _lobbyOppKeep || null;

                    if (data.host === NET.socket.id) {
                        NET.role = 'host';
                        NET.myPlayer = 1;
                        NET.opponentName = (NET._lobbyOpp && NET._lobbyOpp.name) || data.guestUsername || 'Player 2';
                    } else if (data.guest === NET.socket.id) {
                        NET.role = 'guest';
                        NET.myPlayer = 2;
                        NET.opponentName = (NET._lobbyOpp && NET._lobbyOpp.name) || data.hostUsername || 'Player 1';
                    } else {
                        // Socket id didn't match either slot — this happens if the
                        // socket reconnected (new id) between create/join and this
                        // event. Fall back to the role we already chose when we
                        // created vs joined the room (set in the create-room /
                        // join-room callbacks). Without this the client would keep a
                        // stale/null role and you can end up with two "guests" and no
                        // authoritative host (match never starts / desyncs).
                        if (NET.role === 'host') {
                            NET.myPlayer = 1;
                            NET.opponentName = data.guestUsername || 'Player 2';
                        } else if (NET.role === 'guest') {
                            NET.myPlayer = 2;
                            NET.opponentName = data.hostUsername || 'Player 1';
                        }
                        console.warn('[NET] room-full: socket id ' + NET.socket.id +
                            ' matched neither host(' + data.host + ') nor guest(' + data.guest +
                            ') — falling back to self-assigned role "' + NET.role + '".');
                    }

                    NET.connected = true;
                    NET.online = true;

                    if (data.rejoinToken) {
                        NET.rejoinToken = data.rejoinToken;
                        try {
                            sessionStorage.setItem('ew_rejoinToken', data.rejoinToken);
                            sessionStorage.setItem('ew_rejoinRoom', NET.roomCode);
                            sessionStorage.setItem('ew_rejoinRole', NET.role);
                        } catch(e) {}
                    }

                    if (data.ranked) {
                        NET.ranked = true;
                        NET.matchMapModeId = data.mapModeId || null;
                        { try { if (NET.matchMapModeId && typeof window._hqArenaWarm === 'function') { const _aw = window._hqArenaWarm(NET.matchMapModeId, true); if (_aw) _aw.catch(() => {}); } } catch (e) {} }   // THE ARENAS (E8): the arena's room surveyed while the players file their rosters
                        NET.matchTeamSize = data.teamSize || 4;
                        NET.matchRankedMode = data.rankedMode || 'arena';
                    }

                    if (!data.ranked) {
                        if (NET.role === 'host') {
                            NET.friendlyConfig = _friendlyGetConfig();

                            _friendlyEmitConfig();
                        } else if (data.friendlyConfig) {
                            NET.friendlyConfig = data.friendlyConfig;
                            if (data.friendlyConfig.mapId && typeof window._ewOnlineArenaPrep === 'function') { try { window._ewOnlineArenaPrep(data.friendlyConfig.mapId); } catch (e) {} }   // THE ARENAS ONLINE: the guest surveys from the join
                        }
                    }

                    if (_queueTimerInterval) {
                        clearInterval(_queueTimerInterval);
                        _queueTimerInterval = null;
                    }
                    _inQueue = false;

                    document.getElementById('lobbyYouAre').textContent =
                        NET.myPlayer === 1 ?
                        'You are Player 1 (Blue Team) — you control the left party.' :
                        'You are Player 2 (Red Team) — you control the right party.';

                    var summaryEl = document.getElementById('lobbyConfigSummary');
                    if (summaryEl) {
                        var cfg = NET.friendlyConfig;
                        if (cfg && !data.ranked) {
                            var modeLbl = cfg.mode || 'arena';
                            var mpM = (typeof MULTIPLAYER_MODES !== 'undefined') ? MULTIPLAYER_MODES[modeLbl] : null;
                            if (mpM && mpM.label) modeLbl = mpM.label;
                            var mapLbl = cfg.mapId || '?';
                            var gmM = (typeof GAME_MODES !== 'undefined') ? GAME_MODES[cfg.mapId] : null;
                            if (gmM && gmM.label) mapLbl = gmM.label;
                            summaryEl.textContent = 'Host picked: ' + modeLbl + ' on ' + mapLbl + ', ' + (cfg.teamSize || 4) + 'v' + (cfg.teamSize || 4) + ', ' + (cfg.rounds || 15) + ' rounds';
                            summaryEl.style.display = 'block';
                        } else {
                            summaryEl.style.display = 'none';
                        }
                    }

                    _showPage('lobbyConnected');
                    /* THE SQUAD DESK (2026-09-30): a squad picked before the lobby skips the party builder — the ready room
                       covers the lock-in and the host starts the match as soon as both squads are in */
                    NET._squad = (window._ewSquad && window._ewSquad.mode === 'online' && Array.isArray(window._ewSquad.slots) && window._ewSquad.slots.length)
                        ? JSON.parse(JSON.stringify(window._ewSquad)) : null;
                    if (NET._squad && window._ewReadyRoomOpen) window._ewReadyRoomOpen();

                    setTimeout(function() {
                        if (window._enterOnlineMode) {
                            window._enterOnlineMode();
                        } else {
                            console.error('[NET] _enterOnlineMode is not defined!');
                        }
                    }, 1500);
                });

                NET.socket.on('match-found', function(data) {
                    console.log('[MM] Match found!', data);
                    NET.roomCode = data.roomCode;
                    NET.ranked = true;
                    NET.matchMapModeId = data.mapModeId || null;
                    { try { if (NET.matchMapModeId && typeof window._hqArenaWarm === 'function') { const _aw = window._hqArenaWarm(NET.matchMapModeId, true); if (_aw) _aw.catch(() => {}); } } catch (e) {} }   // THE ARENAS (E8): the arena's room surveyed while the players file their rosters
                    NET.matchTeamSize = data.teamSize || 4;
                    NET.matchRankedMode = data.rankedMode || 'arena';
                    NET.opponentName = data.opponent || 'Opponent';
                    NET.opponentElo = data.opponentElo || 1200;

                    _setStatus('lobbyQueueStatus', 'Match found! vs ' + data.opponent + ' (ELO ' + data.opponentElo + ')', 'connected');
                    var _qs = document.getElementById('lobbyQueueSearching');   // THE QUEUE: the radar locks on (styles-base.css)
                    if (_qs) _qs.classList.add('is-found');
                    try { if (typeof playSfx === 'function') playSfx('uiButtonConfirm'); } catch (e) {}
                    /* THE ROOM: MATCH FOUND — both names, both squads, the drawn map and the rules, and the server's 5 s
                       countdown (lobby-go); LEAVE sends the other seat back to searching */
                    if (_queueTimerInterval) { clearInterval(_queueTimerInterval); _queueTimerInterval = null; }
                    _inQueue = false;
                    NET.role = data.role === 'guest' ? 'guest' : 'host';
                    NET.myPlayer = NET.role === 'guest' ? 2 : 1;
                    if (data.lobby) {
                        var _lb = data.lobby;
                        if (data.countdown && !(_lb.goIn > 0)) _lb.goIn = data.countdown;
                        _lrShow(_lb);
                    }
                });

                NET.socket.on('queue-status', function(data) {
                    if (!_inQueue) return;
                    var statusEl = document.getElementById('lobbyQueueStatus');
                    if (statusEl && data.queueSize > 1) {
                        statusEl.textContent = 'Searching… (' + data.queueSize + ' in queue)';
                    }
                });

                NET.socket.on('queue-left', function() {
                    _inQueue = false;
                });

                NET.socket.on('player-disconnected', function(data) {
                    if (!NET.online) return;

                    /* Opponent left AFTER the match was decided (e.g. via the
                       result screen's Main Menu button). Don't yank the local
                       player off their victory screen with a reload — just
                       note it and retire the rematch button. */
                    var st = window._gameState;
                    if (data.postMatch || window._ewDecided(st)) {
                        NET.connected = false;
                        NET._rematchState = null;
                        if (data.postMatch && data.reconnectable) {
                            /* THE RESULT HOLD: they dropped, their seat is kept — the rematch waits for them */
                            ewToast('Your opponent lost connection — waiting for them to come back.', 4000);
                            _ewSetRematchBtn('Opponent Reconnecting…', true, 'Your opponent lost connection. Their seat is held for 5 minutes.', 'wait');
                            return;
                        }
                        ewToast('Your opponent left the match.', 4000);
                        _ewSetRematchBtn('Opponent Left', true, 'Your opponent left. No rematch from this room.', 'off');
                        return;
                    }

                    if (!data.reconnectable) {
                        NET.connected = false;
                        ewToast('Your opponent (' + (data.role === 'host' ? 'Player 1' : 'Player 2') + ') disconnected.', 4000);
                        window.location.reload();
                        return;
                    }

                    NET.connected = false;
                    var oppLabel = data.role === 'host' ? 'Player 1' : 'Player 2';
                    _showReconnectOverlay(oppLabel, data.remainingSeconds || 90);
                });
                /* THE SEAT HOLD (PvP playtest 2026-11-09 B3): the absent seat's page is reloading and asked the
                   server to keep its seat longer — the countdown follows the server's new deadline */
                NET.socket.on('opponent-hold', function(data) {
                    if (!NET.online || !data || !(data.remainingSeconds > 0) || !_reconnectOverlay || _ewPostMatch()) return;
                    var oppL = data.role === 'host' ? 'Player 1' : 'Player 2';
                    _setReconnectDeadline(data.remainingSeconds, '⚠️ ' + oppL + '\'s game is busy or reloading — holding their seat…');
                });

                NET.socket.on('player-rejoined', _beginSnapshotRecovery);
                /* THE ROOM ON A RELOAD (two-seat check 2026-11-10): a page that RELOADED mid-match came back into the fight on
                   the bare baked board (the old voxel columns, no site room): the snapshot's applyGameMode ran before this
                   fresh page had surveyed the arena's room, and the renderer reads the room once, when the fight is drawn
                   (three-renderer.js _arenaLatch). The room is surveyed FIRST (the same warm the lobby runs), then the
                   snapshot is applied; a survey that never answers is waited for at most RECOVERY_ARENA_WAIT_MS, well
                   inside the restore window. A page still in its fight (a socket drop) has its room and waits for nothing.
                   Viewer-local, nothing on `state`. */
                var RECOVERY_ARENA_WAIT_MS = 30000, _rcArena = { key: null, done: true };
                function _recoveryArenaWait(data, then) {
                    try {
                        var st = window._gameState, ctx = data && data.state && data.state._onlineContext, id = ctx && ctx.mapModeId;
                        if (!id || typeof window.hqArenaOf !== 'function') return false;
                        if (st && st.phase === 'battle') return false;
                        var a = window.hqArenaOf(id);
                        if (!a || a.ready || a.failed) return false;
                        var key = data.id + ':' + id;
                        if (_rcArena.key === key) return !_rcArena.done;
                        _rcArena = { key: key, done: false };
                        var go = function() {
                            if (_rcArena.key !== key || _rcArena.done) return;
                            _rcArena.done = true;
                            if (typeof then === 'function') then(); else _onRecoverySnapshot(data);
                        };
                        var p = null;
                        try { p = (typeof window._hqArenaWarm === 'function') ? window._hqArenaWarm(id, true) : null; } catch (e) { p = null; }
                        if (p && typeof p.then === 'function') p.then(go, go);
                        else setTimeout(function() {
                            try { if (typeof window.hqArenaUpgrade === 'function') window.hqArenaUpgrade(id, { compile: true }); } catch (e) { console.warn('[ARENA] recovery upgrade failed', id, e); }
                            go();
                        }, 30);
                        setTimeout(go, RECOVERY_ARENA_WAIT_MS);
                        return true;
                    } catch (e) { return false; }
                }
                /* THE HOST'S RELOAD, RESTORED (2026-11-11): the seat is held while a page reloads (PR #1075), but the match
                   lives on the host's page, so a host reload still ended it for both seats. The host now keeps its own
                   whole match in sessionStorage while it plays (_hostSaveWrite, taken only on a quiet board with a unit
                   up) and a host page that boots into a rejoin lays it back: the arena's room first (the same wait the
                   guest's reload uses), then the same state path a reloaded guest takes, with the host's seat and
                   controllers (_restoreOnlineContext). The recovery poll then sends the guest its snapshot as after any
                   drop, so both seats land on the same state; an action that was mid-flight at the reload is undone for
                   both. No save, another match's save, or a save that will not apply = the old "host page lost its
                   active match" notice. Nothing new on `state`; the save never leaves the host's own browser. */
                function _hostRestoreBegin() {
                    var save = null;
                    try { save = JSON.parse(sessionStorage.getItem('ew_hostSave') || 'null'); } catch (e) { save = null; }
                    if (!save || !NET.matchId || save._matchId !== NET.matchId || save.phase !== 'battle' || save.winner
                        || !Array.isArray(save.units) || !save.units.length) return false;
                    delete save._hostSaveAt;
                    NET._hostRestoring = true;
                    var data = { id: 'host:' + NET.matchId, state: save };
                    var go = function() {
                        if (!NET._hostRestoring) return;
                        if (!NET.online || NET.role !== 'host' || NET._recoveryFailed || save._matchId !== NET.matchId) { NET._hostRestoring = false; return; }
                        if (_recoveryArenaWait(data, go)) return;
                        var ok = false, st = window._gameState;
                        try { ok = _applyRemoteState(save) && st && st.phase === 'battle'; } catch (e) { console.warn('[NET] host restore failed', e); ok = false; }
                        NET._hostRestoring = false;
                        if (ok) {
                            NET._bootRejoin = false;
                            NET.lastSyncJson = '';
                            NET._leanSent = null;
                            console.log('[NET] Host match restored from this page\'s own save');
                        }
                    };
                    go();
                    return true;
                }
                function _onRecoverySnapshot(data) {
                    if (!NET.online || NET.role !== 'guest' || !data || data.id !== NET._recoveryId ||
                        data.matchId !== NET.matchId || NET._recoveryFailed) return;
                    // Retry packets are acknowledged again without replaying scene boot.
                    if (NET._appliedRecovery !== data.id) {
                        if (_recoveryArenaWait(data)) return;   // THE ROOM ON A RELOAD: the arena's room first
                        if (!_applyRemoteState(data.state)) return;
                        NET._appliedRecovery = data.id;
                    }
                    NET.socket.emit('recovery-applied', { id: data.id, matchId: NET.matchId,
                        checksum: _ewStateChecksum(window._gameState) });
                }
                NET.socket.on('recovery-snapshot', _onRecoverySnapshot);
                NET.socket.on('recovery-verify', function(data) {
                    if (!NET.online || NET.role !== 'host' || !data || data.id !== NET._recoveryId ||
                        data.matchId !== NET.matchId || NET._recoveryFailed) return;
                    NET.socket.emit('recovery-confirmed', { id: data.id, matchId: NET.matchId,
                        checksum: _ewStateChecksum(window._gameState, _guestViewFilter(null)) });
                });
                NET.socket.on('recovery-complete', function(data) {
                    if (!NET.online || !data || data.id !== NET._recoveryId || data.matchId !== NET.matchId || NET._recoveryFailed) return;
                    NET.connected = true;
                    NET._completedRecovery = data.id;
                    _hideReconnectOverlay();
                    if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(true);
                    if (NET.role === 'host') { NET.lastSyncJson = ''; NET._leanSent = null; window._broadcastState(); }
                    ewToast('Match restored — ready to continue.', 2500);
                });
                NET.socket.on('recovery-failed', function(data) {
                    if (NET.online && data && data.id === NET._recoveryId && data.matchId === NET.matchId) _recoveryFailure(data.reason);
                });
                NET.socket.on('result-rejoined', function(data) {
                    var st = window._gameState;
                    if (NET.online && !NET._recoveryFailed && data && data.matchId === NET.matchId && window._ewDecided(st)) {
                        NET.connected = true;
                        /* both seats are back on the result: votes cast before the drop are void on the server too */
                        NET._rematchState = null;
                        if (data.role !== NET.role) ewToast('Your opponent is back.', 2500);
                        _ewSetRematchBtn('Request Rematch', false, 'Both players are back. Both must agree to a rematch.', '');
                    }
                });
                NET.socket.on('match-generation', function(data) {
                    if (!NET.online || !data || typeof data.matchId !== 'string') return;
                    _hideReconnectOverlay();
                    NET.matchId = data.matchId;
                    NET.lastSyncJson = '';
                    NET._leanSent = null;   // THE LEAN SYNC: a new generation gets the full state
                    NET._appliedRecovery = null;
                    if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false);
                });

                NET.socket.on('match-forfeit', function(data) {
                    _hideReconnectOverlay();
                    /* Match already decided locally — a trailing forfeit from a
                       post-result disconnect must not reload us off the result
                       screen or flip the recorded winner. */
                    var stF = window._gameState;
                    if (window._ewDecided(stF)) return;
                    var forfeitPlayer = data.forfeitPlayer;
                    var myP = NET.myPlayer;
                    if (forfeitPlayer === myP) {

                        ewToast('You were disconnected too long — match forfeited.', 5000);
                        window.location.reload();
                    } else {

                        ewToast(data.reason === 'turn-timer' ? 'Your opponent held the turn too long. You win by forfeit!' : 'Your opponent failed to reconnect. You win by forfeit!', 5000);
                        if (typeof window.triggerOnlineForfeitWin === 'function') {
                            window.triggerOnlineForfeitWin(forfeitPlayer, data.reason);
                            /* the server closed the room with the forfeit: no rematch with nobody (the result screen
                               sets its button a moment after it opens, so this lands after it) */
                            NET.connected = false;
                            setTimeout(function() { if (_ewPostMatch()) _ewSetRematchBtn('Opponent Left', true, 'Your opponent is gone and the room has closed. No rematch from this room.', 'off'); }, 1500);
                        } else {

                            if (typeof addLog === 'function') addLog('Opponent forfeited (disconnect timeout). You win!');
                            setTimeout(function() { window.location.reload(); }, 5000);
                        }
                    }
                });

                NET.socket.on('elo-update', function(data) {
                    console.log('[NET] ELO update received:', data);
                    if (typeof data.myNewElo === 'number') {

                        window._serverEloDelta = data.myEloDelta;
                        window._serverEloAfter = data.myNewElo;

                        if (window.ProfileSystem) {
                            var idx = window.ProfileSystem.getActiveProfileIndex();
                            if (idx !== null) {
                                var p = window.ProfileSystem.loadProfile(idx);
                                if (p) {
                                    p.elo = data.myNewElo;
                                    if (data.myNewElo > (p.peakElo || 0)) p.peakElo = data.myNewElo;
                                    p.eloHistory.push({ elo: data.myNewElo, match: (p.career.matchesPlayed || 0), delta: data.myEloDelta });
                                    if (p.eloHistory.length > 100) p.eloHistory.shift();
                                    window.ProfileSystem.saveProfile(idx, p);
                                }
                            }
                        }

                        var eloTag = document.getElementById('mmEloTag');
                        if (eloTag) eloTag.textContent = 'ELO ' + data.myNewElo;
                    }
                });

                NET.socket.on('friendly-config', function(data) {
                    if (NET.role !== 'guest') return;
                    NET.friendlyConfig = data;
                    if (data && typeof data.demo === 'boolean') {   // THE DEMO: the host's switch is the room's
                        var _demoWas = NET._roomDemo;
                        NET._roomDemo = data.demo;
                        if (data.demo && !_demoWas && NET._squad && typeof window._ewSquadAutoLock === 'function') window._ewSquadAutoLock();   // say so at once if this squad is outside the demo roster
                    }
                    if (data && data.mapId && typeof window._ewOnlineArenaPrep === 'function') window._ewOnlineArenaPrep(data.mapId);   // THE ARENAS ONLINE

                    var hostStatus = document.getElementById('lobbyHostStatus');
                    if (hostStatus) {

                    }
                });

                /* THE ROOM (PvP demo lobby): the seats, the READY lamps and the countdown, from the server */
                NET.socket.on('lobby-state', function(data) { window._lrOnState(data); });
                NET.socket.on('lobby-go', function(data) { window._lrOnGo(data); });
                NET.socket.on('lobby-rules-changed', function() { window._lrOnRulesChanged(); });
                NET.socket.on('lobby-left', function(data) { window._lrOnLeft(data); });
                NET.socket.on('lobby-closed', function(data) { window._lrOnClosed(data); });
                NET.socket.on('lobby-cancelled', function(data) { window._lrOnCancelled(data); });

                NET.socket.on('game-action', function(data) {
                    if (NET.role === 'host' && window._executeRemoteAction) {
                        window._executeRemoteAction(data);
                    }
                });

                NET.socket.on('state-sync', function(data) {
                    if (NET.role !== 'guest' || !data || (NET.matchId && data._matchId !== NET.matchId)) return;
                    if (NET._recovering && !window._ewDecided(data)) return;
                    if (_applyRemoteState(data) && window._ewDecided(data)) {
                        _hideReconnectOverlay();
                        if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false);
                    }
                });

                NET.socket.on('party-config', function(data) {
                    if (NET.role === 'host' && window._applyRemotePartyConfig) {
                        window._applyRemotePartyConfig(data);
                    }
                });

                NET.socket.on('relay', function(data) { window._ewApplyRelay(data); });
            }

            /* Mirror-view check: is this client a pure viewer of a match run
               elsewhere? True for a real online guest, and during replay
               playback (the replay player is a synthetic guest fed from a
               recording instead of a socket). */
            function _ewMirrorView() {
                return NET.role === 'guest' || !!(window._EW_REPLAY && window._EW_REPLAY.playing);
            }

            /* Guest-side relay dispatcher, extracted from _connectSocket so the
               REPLAY player can feed recorded events through the exact same code
               path a live online guest uses. _ewMirrorView() is true for a real
               guest AND during replay playback (was: NET.role === 'guest'). */
            window._ewApplyRelay = function(data) {
                    var st = window._gameState;
                    /* state-checksum reports are consumed by the SERVER (it
                       compares them against the host's stamped hash) and are
                       never meant for the other client — but a pre-upgrade
                       server forwards every relay verbatim, so drop them
                       here instead of falling through the dispatcher. */
                    if (data.type === 'state-checksum') return;
                    /* THE ACTION UNDER WAY: the host turned an order of ours away; nothing was spent. Let go of the click. */
                    if (data.type === 'act-refused') {
                        if (NET.role !== 'guest' || !st) return;
                        if (st._remoteBusyId == null) st._actionExecuting = false;
                        try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.clearGhostUnit) ThreeRenderer.clearGhostUnit('netPending'); } catch (e) {}
                        try { if (data.why !== 'late' && typeof playErrorSfx === 'function') playErrorSfx(); } catch (e) {}
                        try { if (typeof markDirty === 'function') { markDirty('board', 'hud', 'selectedUnit'); renderIfDirty(); } } catch (e) {}
                        return;
                    }
                    /* THE GUEST'S VIEW: a beat the guest sees that involves a unit masked in its snapshot carries that
                       unit's tile — put the body there so the beat plays from where it really is (the renderer's fog
                       gate still hides it; the next snapshot that carries units masks it again) */
                    if (Array.isArray(data._at) && NET.role === 'guest' && st && Array.isArray(st.units)) {
                        data._at.forEach(function(a) {
                            if (!Array.isArray(a)) return;
                            var au = st.units.find(function(u) { return u && u.id === a[0]; });
                            if (!au || !au._netHidden || !isFinite(a[1]) || !isFinite(a[2])) return;
                            au.x = a[1]; au.y = a[2]; au.z = isFinite(a[3]) ? a[3] : 0;
                            au._netAt = 1;   // the checksum still hashes it as sent (masked)
                        });
                    }
                    if (data.type === 'intro-skip') {
                        /* Opponent voted to skip the opening cinematic. Latch the
                           vote (it may arrive before OUR cinematic mounts) and
                           poke the running intro so it can re-check the tally. */
                        window._ewIntroRemoteSkip = true;
                        if (typeof window._ewIntroSkipPoke === 'function') window._ewIntroSkipPoke();
                        return;
                    }
                    if (data.type === 'match-ready') {
                        /* Opponent's loading screen finished warming its assets.
                           Latch it (it can arrive before OUR loading screen
                           mounts) and poke the waiting screen — see battle.js
                           _lsAwaitRemoteReady (both-clients-ready start barrier). */
                        window._ewRemoteMatchReady = true;
                        if (typeof window._ewMatchReadyPoke === 'function') window._ewMatchReadyPoke();
                        return;
                    }
                    if (data.type === 'intro-done') {
                        /* Guest's opening cinematic finished. The HOST holds the
                           engine start (beginBlitzRound / shot clock) on this —
                           see battle.js _syncedAfterVSSplash. */
                        window._ewRemoteIntroDone = true;
                        if (typeof window._ewIntroDonePoke === 'function') window._ewIntroDonePoke();
                        return;
                    }
                    if (data.type === 'rematch-request') {
                        if (data.matchId !== NET.matchId) return;
                        if (!NET._rematchState) NET._rematchState = {
                            1: false,
                            2: false
                        };
                        NET._rematchState[data.from] = true;

                        if (typeof window.addLog === 'function') {
                            window.addLog('Your opponent wants a rematch!');
                        }

                        var me = NET.myPlayer;
                        if (!NET._rematchState[me]) {
                            var btn = document.getElementById('nextMatchBtn');
                            if (btn) {
                                btn.textContent = 'Accept Rematch';
                                btn.disabled = false;
                            }
                            if (typeof window._vicRematchNote === 'function') window._vicRematchNote('Your opponent wants a rematch. Press ACCEPT REMATCH to play again.', 'call');
                        }

                        if (NET._rematchState[1] && NET._rematchState[2]) {
                            if (typeof window._startOnlineRematch === 'function') window._startOnlineRematch();
                        }
                    }

                    if (data.type === 'rematch-accept') {
                        if (typeof window.continueToNextMatch === 'function') window.continueToNextMatch();
                    }

                    if (data.type === 'guest-locked') {
                        var lock = NET._lockState;
                        if (lock) lock.guestPartyReceived = true;
                        if (window._ewReadyRoomMark) window._ewReadyRoomMark('opp');

                        /* For ranked, try auto-start now that guest is locked */
                        if (NET.ranked && typeof _tryAutoStartRanked === 'function') {
                            _tryAutoStartRanked();
                        }

                        if (typeof window.render === 'function') window.render();
                    }

                    /* THE ARENAS ONLINE: the guest surveys the match's arena when asked and says when its room is ready */
                    if (data.type === 'arena-check' && NET.role === 'guest' && data.mapId) {
                        /* THE GAME ROOM EDITS: the host's room for this arena (its edit, or the game's own) before the survey */
                        if (data.room && typeof window.hqRoomEditUse === 'function') {
                            var _reChanged = false;
                            try { _reChanged = window.hqRoomEditUse(String(data.room), data.edit || null); } catch (e) { console.warn('[ARENA] the host\'s room edit did not apply', data.room, e); }
                            if (_reChanged && _arenaPrep.id === String(data.mapId)) _arenaPrep = { id: null, ready: false, gen: _arenaPrep.gen };
                        }
                        /* THE CHESS POSITIONS: the host's position before the survey */
                        if (data.chess !== undefined && data.chess !== null && typeof window.hqLgChessSet === 'function') {
                            var _chChanged = false;
                            try { _chChanged = window.hqLgChessSet(data.chess); } catch (e) { console.warn('[ARENA] the host\'s chess position did not apply', data.chess, e); }
                            if (_chChanged && _arenaPrep.id === String(data.mapId)) _arenaPrep = { id: null, ready: false, gen: _arenaPrep.gen };
                        }
                        _onlineArenaPrep(data.mapId);
                        if (window._ewOnlineArenaBusy && window._ewOnlineArenaBusy(data.mapId)) _emit('relay', { type: 'arena-busy', mapId: data.mapId });   // THE SLOW SEAT: still surveying
                    }
                    if (data.type === 'arena-busy' && NET.role === 'host' && data.mapId) NET._guestArenaBusyAt = Date.now();
                    if (data.type === 'arena-ready' && NET.role === 'host' && data.mapId) {
                        if ((data.sig || '') !== _arenaRoomSig(String(data.mapId))) _emit('relay', _arenaCheckMsg(String(data.mapId)));   // THE GAME ROOM EDITS: surveyed on another room — ask again with the host's
                        else { NET._guestArenaReady = String(data.mapId); _tryAutoStartRanked(); }
                    }

                    if (data.type === 'host-locked') {
                        /* Guest learns the host has locked in */
                        var lockHL = NET._lockState;
                        if (lockHL) lockHL.hostLocked = true;
                        if (window._ewReadyRoomMark) window._ewReadyRoomMark('opp');
                        /* THE SQUAD DESK: host-locked follows the host's own lock reset (a rematch included), so a squad already
                           locked here is sent again — the host never misses it to a reset that landed after it */
                        if (NET._squad && NET.role === 'guest' && lockHL && lockHL.guest && window._sendPartyConfig) window._sendPartyConfig();
                        if (typeof window.addLog === 'function') window.addLog('Opponent has locked in their party.');
                        if (typeof window.render === 'function') window.render();
                    }

                    if (data.type === 'game-mode' && _ewMirrorView()) {
                        if (data.modeId && typeof window._rawApplyGameMode === 'function') {
                            window._rawApplyGameMode(data.modeId);
                            if (typeof window.repairPartyBuilderState === 'function') window.repairPartyBuilderState();
                        }

                        var s1 = document.getElementById('gameModeSelectSetup');
                        var s2 = document.getElementById('gameModeSelect');
                        if (s1) s1.value = data.modeId;
                        if (s2) s2.value = data.modeId;

                        var lock2 = NET._lockState;
                        if (lock2) {
                            lock2.guest = false;
                            lock2.guestPartyReceived = false;
                        }
                        if (st) {
                            st.teamLockedIn = false;
                            if (typeof window.addLog === 'function') window.addLog('Host changed the map size. Please re-lock your team.');
                        }
                        if (typeof window.render === 'function') window.render();
                    }

                    if (data.type === 'multiplayer-mode' && _ewMirrorView()) {
                        if (data.modeId) {
                            activeMultiplayerMode = data.modeId;
                        }
                        if (typeof window.addLog === 'function') window.addLog('Host selected mode: ' + (data.modeId || '?'));
                        if (typeof window.render === 'function') window.render();
                    }

                    if (data.type === 'camera-events' && _ewMirrorView()) {
                        var events = data.events || [];
                        for (var ci = 0; ci < events.length; ci++) {
                            var camEvt = events[ci];
                            if (camEvt.type === 'offensive') {

                                var src = typeof window.unitFromId === 'function' ? window.unitFromId(camEvt.srcId) : null;
                                var tgt = typeof window.unitFromId === 'function' ? window.unitFromId(camEvt.tgtId) : null;

                                /* Fallback actors carry the REAL owning player
                                   (relayed) — hardcoding player:2 made the fog
                                   gate treat an unresolved HOST attacker as one
                                   of the guest's own (always-visible) units. */
                                if (!src) src = {
                                    x: camEvt.srcX,
                                    y: camEvt.srcY,
                                    player: camEvt.srcPlayer || 1,
                                    id: camEvt.srcId
                                };
                                if (!tgt) tgt = {
                                    x: camEvt.tgtX,
                                    y: camEvt.tgtY,
                                    player: camEvt.tgtPlayer || null,
                                    id: camEvt.tgtId
                                };

                                var camOpts = {};
                                if (camEvt.attackName) camOpts.attackName = camEvt.attackName;
                                if (camEvt.sourceHold) camOpts.sourceHold = camEvt.sourceHold;
                                if (camEvt.targetHold) camOpts.targetHold = camEvt.targetHold;
                                if (camEvt.travelMs > 0) camOpts.travelMs = camEvt.travelMs;
                                if (camEvt.shotKind) camOpts.shotKind = camEvt.shotKind;
                                if (camEvt.spellId) camOpts.spellId = camEvt.spellId;
                                if (camEvt.comboPartnerId != null) camOpts.comboPartnerId = camEvt.comboPartnerId;
                                if (camEvt.holdAfterLaunchMs != null) camOpts.holdAfterLaunchMs = camEvt.holdAfterLaunchMs;
                                if (camEvt.descentCam) camOpts.descentCam = camEvt.descentCam;
                                if (camEvt.noActionCam) camOpts.noActionCam = true;
                                if (camEvt._noCinematic) camOpts._noCinematic = true;
                                if (camEvt.menuHold) camOpts.menuHold = true;
                                if (camEvt.frameTiles && camEvt.frameTiles.length) camOpts.frameTiles = camEvt.frameTiles;
                                if (Array.isArray(camEvt.frameUnitIds) && camEvt.frameUnitIds.length) camOpts.frameUnitIds = camEvt.frameUnitIds;
                                if (camEvt.extraTargetIds && camEvt.extraTargetIds.length
                                    && typeof window.unitFromId === 'function') {
                                    var _ets = [];
                                    for (var ei = 0; ei < camEvt.extraTargetIds.length; ei++) {
                                        var _eu = window.unitFromId(camEvt.extraTargetIds[ei]);
                                        if (_eu) _ets.push(_eu);
                                    }
                                    if (_ets.length) camOpts.extraTargets = _ets;
                                }
                                camOpts._ewPaced = true;   // THE DEMIURGE'S CATACLYSMS: the host's holds already carry the row's stagePace
                                if (typeof window.playOffensiveActionCamera === 'function') {
                                    window.playOffensiveActionCamera(src, tgt, camOpts);
                                }
                            }
                        }
                    }

                    /* Standalone cinematic beat (freeze-frame / grade /
                       slow-mo / insert card) replayed locally by the guest. */
                    if (data.type === 'cine-fx' && _ewMirrorView()) {
                        if (window.CineFX && typeof window.CineFX.play === 'function') {
                            window.CineFX.play(data.fx, data.payload || {});
                        }
                    }

                    if (data.type === 'announcement' && _ewMirrorView()) {
                        if (typeof window.showAnnouncementBanner === 'function') {
                            window.showAnnouncementBanner(data.title, data.subtitle, data.kind, function() {});
                        }
                    }

                    if (data.type === 'press-feedback' && _ewMirrorView() && typeof window._pressDialogueLine === 'function') {
                        // fog: a press inside the fog says nothing (it would reveal who fought where)
                        var _pfU = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        var _pfSeen = !(st && st.fogOfWar) || (_pfU && _pfU.player === _myPlayer())
                            || (typeof window._isTileVisibleToViewer === 'function' && window._isTileVisibleToViewer(data.x, data.y));
                        var _pfLine = window._pressDialogueLine(data);
                        if (_pfSeen && _pfLine && typeof showBattleDialogue === 'function') showBattleDialogue([_pfLine], 1100);
                        // THE AP TALLY: the same lines in this seat's corner, in this seat's colours
                        if (_pfSeen && data.tally && typeof window._acApTallyShow === 'function') {
                            window._acApTallyShow({ side: data.tally.player === _myPlayer() ? 'own' : 'enemy', unitId: data.tally.unitId, rows: data.tally.rows, total: data.tally.total });
                        }
                    }

                    if (data.type === 'ap-tally-pre' && _ewMirrorView() && typeof window._acApTallyPre === 'function') {
                        window._acApTallyPre({ player: data.player, unitId: data.unitId, k: data.k, label: data.label, mult: data.mult });
                    }

                    if (data.type === 'turn-banner' && _ewMirrorView()) {
                        if (typeof window.showTurnBanner === 'function') {
                            var blitzUnit = null;
                            if (data.blitzUnitId && st && st.units) {
                                blitzUnit = st.units.find(function(u) { return u.id === data.blitzUnitId; }) || null;
                            }
                            window.showTurnBanner(data.player, data.roundNum, data.isNewRound, blitzUnit);
                        }
                    }

                    if (data.type === 'turn-skip' && _ewMirrorView()) {
                        if (typeof window.showTurnSkipCam === 'function') window.showTurnSkipCam(data.unitId);
                    }

                    if (data.type === 'round-banner' && _ewMirrorView()) {
                        if (typeof window.showRoundBanner === 'function') {
                            window.showRoundBanner(data.roundNum, function() {});
                        }
                    }

                    /* The end-of-round detonation multi-cam (see the host
                       wrapper above). Fog is ENFORCED: a strike on a tile the
                       guest cannot see plays no camera (the host's own loop
                       gates on isVisible the same way). */
                    if (data.type === 'det-cine' && _ewMirrorView() && data.ds) {
                        var _dsVis = !st || !st.fogOfWar
                            || (typeof _isTileVisibleToViewer === 'function' && _isTileVisibleToViewer(data.ds.x, data.ds.y));
                        if (_dsVis && typeof window.playDetonationCinematic === 'function') {
                            try { window.playDetonationCinematic(data.ds, { descentMs: data.descentMs || 0, relayed: true }); } catch (e) {}
                        }
                    }

                    /* THE SHOT FOCUS (see the host wrapper above): fog is ENFORCED, a hit on a tile the guest can't
                       see moves no camera */
                    if (data.type === 'eor-shot-focus' && _ewMirrorView()
                        && Number.isFinite(data.x) && Number.isFinite(data.y)) {
                        var _sfVis = !st || !st.fogOfWar
                            || (typeof _isTileVisibleToViewer === 'function' && _isTileVisibleToViewer(data.x, data.y));
                        if (_sfVis && typeof window.playEorShotFocus === 'function') {
                            try {
                                window.playEorShotFocus(data.x, data.y,
                                    { duration: Number.isFinite(data.duration) ? data.duration : undefined, relayed: true });
                            } catch (e) {}
                        }
                    }

                    /* THE TOUR FOR BOTH SEATS (see the host wrappers above): a dive onto a tile this seat can't see moves
                       no camera; the board read frames this seat's own field */
                    if (data.type === 'eor-focus' && _ewMirrorView()
                        && Number.isFinite(data.x) && Number.isFinite(data.y)) {
                        var _efVis = !st || !st.fogOfWar
                            || (typeof _isTileVisibleToViewer === 'function' && _isTileVisibleToViewer(Math.round(data.x), Math.round(data.y)));   // a weather system's middle is a half square (4.5, 4.5): judged on its nearest square
                        if (_efVis && typeof window.eorFocusCamera === 'function') {
                            try {
                                window.eorFocusCamera(data.x, data.y,
                                    { duration: Number.isFinite(data.duration) ? data.duration : undefined, relayed: true });
                            } catch (e) {}
                        }
                    }
                    if (data.type === 'eor-read' && _ewMirrorView() && typeof window.showEndOfRoundOverview === 'function') {
                        try { window.showEndOfRoundOverview(null, { relayed: true }); } catch (e) {}
                    }

                    if (data.type === 'player-turn-announce' && _ewMirrorView()) {
                        if (typeof window.showPlayerTurnAnnounce === 'function' && data.player) {
                            var _ptaUnit = null;
                            if (data.unitId && st && st.units) {
                                _ptaUnit = st.units.find(function(u) { return u.id === data.unitId; }) || null;
                            }
                            /* The announce only needs .player to pick the label
                               ("Your Turn" vs "Opponent's Turn") and color. */
                            window.showPlayerTurnAnnounce(_ptaUnit || { player: data.player });
                        }
                    }

                    if (data.type === 'possessed-activation' && _ewMirrorView()) {
                        if (typeof window.showPossessedActivation === 'function' && data.unitId && st && st.units) {
                            var _paUnit = st.units.find(function(u) { return u.id === data.unitId; }) || null;
                            if (_paUnit) window.showPossessedActivation(_paUnit);
                        }
                    }

                    if (data.type === 'stealth-reveal-banner' && _ewMirrorView()) {
                        /* Re-run the viewer-relative banner on the mirror. The
                           wrapped global only re-emits on the host, so this
                           can't echo. Prefer the live unit (right name after
                           renames); fall back to the relayed name/player. */
                        if (typeof window.showStealthRevealBanner === 'function' && data.player) {
                            var _srbUnit = (data.unitId && st && st.units)
                                ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                            window.showStealthRevealBanner(_srbUnit
                                || { player: data.player, name: data.name || 'A unit' });
                        }
                    }

                    if (data.type === 'nexus-fx' && _ewMirrorView()) {
                        /* Zone beat on the mirror: banner / SFX / shake only
                           (relayed=true) — zones are public knowledge, no fog
                           gate; the positional floats came through
                           'floating-text' with their own gate. */
                        if (typeof window._nexusFx === 'function') {
                            window._nexusFx({
                                kind: data.kind, section: data.section, player: data.player,
                                x: data.x, y: data.y, prog: data.prog, thr: data.thr, sub: data.sub
                            }, true);
                        }
                    }

                    if (data.type === 'floating-text' && _ewMirrorView()) {
                        // Fog gate: don't render combat numbers happening inside
                        // the fog — they'd reveal hidden enemy positions/fights.
                        var _ftVisible = true;
                        if (st && st.fogOfWar && typeof window._isTileVisibleToViewer === 'function') {
                            _ftVisible = window._isTileVisibleToViewer(data.x, data.y);
                        }
                        if (_ftVisible && typeof window.showFloatingTextAtTile === 'function') {
                            /* Rebuild the record-juice attribution opts so the
                               guest's display layer can restyle a number that
                               breaks the GUEST's own Biggest Hit record. */
                            var _ftOpts = (data.dmgAmt > 0) ? { _dmgAmt: data.dmgAmt, _dmgBy: data.dmgBy } : {};
                            /* THE HIT READ: rebuild the host's hit facts so
                               the guest's number reads the same hit. */
                            var _ftHit = data.hit;
                            if (_ftHit && typeof _ftHit === 'object' && Number.isFinite(Number(_ftHit.p))) {
                                _ftOpts._hitPct = Number(_ftHit.p);
                                if (typeof _ftHit.t === 'string') _ftOpts._hitType = _ftHit.t;
                                if (_ftHit.c) _ftOpts._hitCrit = 1;
                                if (_ftHit.w === 1 || _ftHit.w === -1) _ftOpts._hitWeak = _ftHit.w;
                                if (_ftHit.k) _ftOpts._hitKill = 1;
                                if (_ftHit.s != null && Number.isFinite(Number(_ftHit.s))) _ftOpts._hitP = Number(_ftHit.s);
                                if (_ftHit.wt >= 0 && _ftHit.wt <= 3) _ftOpts._hitW = _ftHit.wt | 0;
                            }
                            window.showFloatingTextAtTile(data.x, data.y, data.text, data.kind, _ftOpts);
                        }
                        /* THE READOUT (mondo 2026-10-17): the host rolls each hit into the
                           action shot's corner TOTAL DMG inside applyDamageToUnit, which
                           never runs here — so the mirror rolls its own from the relayed
                           hit numbers (the shot's chrome is the guest's own, from the
                           action-camera relay). Heal shots roll TOTAL HEALED the same way. */
                        var _ftNum = /^([+\-])(\d+)$/.exec(String(data.text || ''));
                        if (_ftNum) {
                            var _ftAmt = parseInt(_ftNum[2], 10);
                            if (_ftNum[1] === '-' && (data.hit || data.dmgAmt > 0) && !data.nt
                                && (data.kind === 'damage' || data.kind === 'critdmg' || data.kind === 'combo')
                                && typeof _actionCamTallyDamage === 'function') {
                                _actionCamTallyDamage(_ftAmt, data.kind === 'critdmg');
                            } else if (_ftNum[1] === '+' && data.kind === 'heal' && typeof _actionCamTallyHeal === 'function') {
                                _actionCamTallyHeal(_ftAmt);
                            }
                        }
                    }

                    if (data.type === 'key-fx' && _ewMirrorView()) {
                        /* DOOR 6.3: Key celebration at the securing unit. The
                           function fog-gates on the GUEST's own viewer, so a
                           hidden enemy's pickup shows nothing positional. */
                        if (typeof window.playKeySecuredFx === 'function') {
                            window.playKeySecuredFx(data.x, data.y, data.n || 1);
                        }
                    }

                    if (data.type === 'death-cam' && _ewMirrorView()) {
                        /* THE DEATH CLOSE-UP: the body falls on this screen too (slow-mo + clip, as on the host),
                           then the close-up / multi-kill split runs under the GUEST's own fog gate. */
                        var _dcU = st && st.units
                            ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (_dcU && window.ThreeAnim && window.ThreeAnim.isActive && window.ThreeAnim.isActive()) {
                            if (data.style) { st._deathStyleById = st._deathStyleById || {}; st._deathStyleById[_dcU.id] = data.style; }
                            if (!window.ThreeAnim.isDying(_dcU.id)) {
                                window.ThreeAnim.death(_dcU.id);
                                if (window.ThreeAnim.slowMo) window.ThreeAnim.slowMo(0.4, 550);
                            }
                            if (typeof window.playDeathCloseup === 'function') window.playDeathCloseup(_dcU);
                        }
                    }

                    if (data.type === 'trap-spring-cam' && _ewMirrorView()) {
                        /* THE TRAP SPRING SHOT: the guest's own fog gate runs inside the function */
                        if (typeof window.playTrapSpringShot === 'function') {
                            try { window.playTrapSpringShot(data.x, data.y, { victimId: data.victimId, spellId: data.spellId, name: data.name || '' }); } catch (e) {}
                        }
                    }

                    if (data.type === 'unit-fall-follow' && _ewMirrorView()) {
                        /* Camera dives with a falling/grounded unit. The
                           function itself fog-gates on the GUEST's viewer
                           (_shouldCameraFollowUnit), so a hidden enemy's
                           crash never pans the guest's camera. */
                        var _fallU = st && st.units
                            ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (_fallU && typeof window.followUnitFall === 'function') {
                            window.followUnitFall(_fallU, data.duration ? { duration: data.duration } : {});
                        }
                    }

                    if (data.type === 'forced-fall-anim' && _ewMirrorView()) {
                        /* Forced grounding: ride the rig down from flight
                           altitude so the guest sees the fall the moment the
                           host does, instead of an airborne pose snapping to
                           the dirt on the next state-sync. Fog gate: never
                           trace a hidden enemy's drop. Same save/restore
                           dance as walk-anim — the tween's start node reads
                           unit.z, which the sync may already have grounded. */
                        var _ffU = st && st.units
                            ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        var _ffShow = true;
                        if (_ffU && st.fogOfWar && _ffU.player !== NET.myPlayer
                            && typeof window._isTileVisibleToViewer === 'function') {
                            _ffShow = window._isTileVisibleToViewer(data.x, data.y);
                        }
                        if (_ffU && _ffShow && window.ThreeAnim && window.ThreeAnim.isActive()) {
                            var _ffSX = _ffU.x, _ffSY = _ffU.y, _ffSZ = _ffU.z;
                            _ffU.x = data.x;
                            _ffU.y = data.y;
                            _ffU.z = data.fromZ ?? 0;
                            window.ThreeAnim.walkPath(_ffU, [{ x: data.x, y: data.y, z: data.toZ ?? 0 }]);
                            _ffU.x = _ffSX;
                            _ffU.y = _ffSY;
                            _ffU.z = _ffSZ;
                        }
                    }

                    if (data.type === 'cam-action-settle' && _ewMirrorView()) {
                        /* End the relayed cinematic shot on the mirror and ease
                           back to the actor at the resting framing. The helper
                           fog-gates the re-centre itself (hidden enemy actor →
                           angle/zoom settle in place, no pan onto its tile). */
                        if (typeof window._armActionCamSettle === 'function') {
                            window._armActionCamSettle(
                                data.unitId != null ? data.unitId : null,
                                data.x != null ? data.x : undefined,
                                data.y != null ? data.y : undefined,
                                data.delay || 0, true, data.pre ? { requirePre: true } : undefined);
                        }
                    }

                    if (data.type === 'dash-cam-follow' && _ewMirrorView()) {
                        /* Dash/charge follow camera: glide with the dasher from
                           launch to landing. Fog gate on the GUEST's own fog
                           set — both endpoints must be screen-visible, or the
                           pan would trace a hidden unit's dash through the fog. */
                        var _dashVisible = true;
                        if (st && st.fogOfWar && typeof window._isTileVisibleToViewer === 'function') {
                            _dashVisible = window._isTileVisibleToViewer(data.fromX, data.fromY)
                                && window._isTileVisibleToViewer(data.toX, data.toY);
                        }
                        /* Concealment (Invisible / smoke) applies with fog OFF
                           too — never chase a cloaked enemy dasher. */
                        var _dashCaster = (data.casterId != null && st && st.units)
                            ? st.units.find(function(u) { return u.id === data.casterId; }) : null;
                        if (_dashVisible && _dashCaster && _dashCaster.player !== NET.myPlayer
                            && typeof window.isUnitConcealedFrom === 'function'
                            && window.isUnitConcealedFrom(_dashCaster, NET.myPlayer)) {
                            _dashVisible = false;
                        }
                        if (_dashVisible && typeof window.animateDashActionCamera === 'function') {
                            window.animateDashActionCamera(
                                { x: data.fromX, y: data.fromY },
                                { x: data.toX, y: data.toY },
                                { duration: data.duration || 0,
                                  casterId: data.casterId != null ? data.casterId : null,
                                  attackName: data.attackName || '',
                                  _fogAllowed: true }
                            );
                        }
                    }

                    if (data.type === 'walk-anim' && _ewMirrorView()) {
                        var walkUnit = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        // An Invisible / smoked enemy walks unseen: no anim, no camera.
                        if (walkUnit && walkUnit.player !== NET.myPlayer && typeof isUnitConcealedFrom === 'function'
                            && isUnitConcealedFrom(walkUnit, NET.myPlayer)) walkUnit = null;
                        if (walkUnit && data.path && data.path.length > 0) {
                            var _isEnemyWalk = walkUnit.player !== NET.myPlayer;
                            var _fogCheck = (st.fogOfWar && typeof window._isTileVisibleToViewer === 'function')
                                ? window._isTileVisibleToViewer : null;

                            // For an ENEMY walk under fog, trim the animated path
                            // and the camera pan to the VISIBLE portion only —
                            // never trail a hidden unit (or its destination)
                            // through the fog. Friendly walks show in full.
                            var _walkFrom = { x: data.fromX, y: data.fromY, z: data.fromZ ?? 0 };
                            var _walkPath = data.path;
                            var _showWalk = true;
                            if (_isEnemyWalk && _fogCheck) {
                                var _full = [_walkFrom].concat(data.path);
                                var _lastVis = -1, _firstVis = -1;
                                for (var _wi = 0; _wi < _full.length; _wi++) {
                                    if (_fogCheck(_full[_wi].x, _full[_wi].y)) {
                                        if (_firstVis < 0) _firstVis = _wi;
                                        _lastVis = _wi;
                                    }
                                }
                                if (_lastVis < 0) {
                                    _showWalk = false;           // fully hidden walk
                                } else if (_firstVis === 0) {
                                    // Visible from the start: animate up to the
                                    // last visible step, then let the unit vanish
                                    // into the fog (the sync places it silently).
                                    _walkPath = _full.slice(1, _lastVis + 1);
                                } else {
                                    // Emerges INTO vision mid-path: start the
                                    // visible animation at the first seen tile.
                                    _walkFrom = _full[_firstVis];
                                    _walkPath = _full.slice(_firstVis + 1, _lastVis + 1);
                                }
                                if (_walkPath.length === 0) _showWalk = false;
                            }
                            if (_showWalk) {
                                var _threeOk = false;
                                if (window.ThreeAnim && window.ThreeAnim.isActive()) {
                                    var _savedX = walkUnit.x, _savedY = walkUnit.y, _savedZ = walkUnit.z;
                                    walkUnit.x = _walkFrom.x;
                                    walkUnit.y = _walkFrom.y;
                                    walkUnit.z = _walkFrom.z ?? 0;
                                    window.ThreeAnim.walkPath(walkUnit, _walkPath);
                                    walkUnit.x = _savedX;
                                    walkUnit.y = _savedY;
                                    walkUnit.z = _savedZ;
                                    _threeOk = true;
                                }
                                if (!_threeOk && typeof window.animateWalkPath === 'function') {
                                    var _savedX2 = walkUnit.x, _savedY2 = walkUnit.y, _savedZ2 = walkUnit.z;
                                    walkUnit.x = _walkFrom.x;
                                    walkUnit.y = _walkFrom.y;
                                    if (_walkFrom.z !== undefined) walkUnit.z = _walkFrom.z;
                                    window.animateWalkPath(walkUnit, _walkPath);
                                    walkUnit.x = _savedX2;
                                    walkUnit.y = _savedY2;
                                    walkUnit.z = _savedZ2;
                                }

                                var _walkDest = _walkPath[_walkPath.length - 1];
                                if (_walkDest && typeof focusBoardCameraOnTiles === 'function') {
                                    var _wz = typeof getUserZoomScale === 'function' ? getUserZoomScale() : 1;
                                    var _dz2 = typeof getDefaultZoom === 'function' ? getDefaultZoom() : 1;
                                    focusBoardCameraOnTiles([{ x: _walkDest.x, y: _walkDest.y }], {
                                        zoom: (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? _wz : _dz2,
                                        holdMs: 99999, persist: true, transitionMs: 500, _fogAllowed: true
                                    });
                                }
                            }
                        }
                    }

                    if (data.type === 'jump-anim' && _ewMirrorView()) {
                        var jumpUnit = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (jumpUnit && jumpUnit.player !== NET.myPlayer && typeof isUnitConcealedFrom === 'function'
                            && isUnitConcealedFrom(jumpUnit, NET.myPlayer)) jumpUnit = null;
                        if (jumpUnit) {
                            var _showJump = true;
                            var _jumpCamX = data.toX, _jumpCamY = data.toY;
                            if (st.fogOfWar && jumpUnit.player !== NET.myPlayer) {
                                var _jfog = typeof window._isTileVisibleToViewer === 'function' ? window._isTileVisibleToViewer : null;
                                if (_jfog) {
                                    var _jFromVis = _jfog(data.fromX, data.fromY);
                                    var _jToVis = _jfog(data.toX, data.toY);
                                    _showJump = _jFromVis || _jToVis;
                                    // Camera may only travel to a VISIBLE tile —
                                    // a hidden landing spot must stay unknown.
                                    if (!_jToVis) { _jumpCamX = data.fromX; _jumpCamY = data.fromY; }
                                }
                            }
                            if (_showJump) {

                                var _jumpThreeOk = false;
                                if (window.ThreeAnim && window.ThreeAnim.isActive()) {
                                    var _jOpts = (data.knock || data.delayMs > 0) ? {} : undefined;
                                    if (data.knock) _jOpts.knock = data.knock;
                                    if (data.delayMs > 0) _jOpts.delayMs = data.delayMs;
                                    window.ThreeAnim.jumpArc(jumpUnit, data.fromX, data.fromY, data.toX, data.toY,
                                        data.fromZ || 0, data.toZ || 0, data.durationMs || 480, _jOpts);
                                    _jumpThreeOk = true;
                                }

                                if (!_jumpThreeOk && typeof window.animateJumpArc === 'function') {
                                    window.animateJumpArc(jumpUnit, data.fromX, data.fromY, data.toX, data.toY,
                                        data.fromZ || 0, data.toZ || 0, data.durationMs || 480);
                                }

                                /* a delayed jump is a spell shot's self leap: the replayed shot owns the camera */
                                if (typeof focusBoardCameraOnTiles === 'function' && !(data.delayMs > 0)) {
                                    var _jz = typeof getUserZoomScale === 'function' ? getUserZoomScale() : 1;
                                    var _djz = typeof getDefaultZoom === 'function' ? getDefaultZoom() : 1;
                                    focusBoardCameraOnTiles([{ x: _jumpCamX, y: _jumpCamY }], {
                                        zoom: (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? _jz : _djz,
                                        holdMs: 99999, persist: true, transitionMs: 400, _fogAllowed: true
                                    });
                                }
                            }
                        }
                    }

                    /* 🎱 Knockback / shove / drag replay (2026-07-26): the
                       guest plays the same waypoint slide the host resolved —
                       bumps, rebounds and all — instead of a state-sync
                       teleport. Same save/restore dance as walk-anim: the
                       sync already placed the unit at its landing tile, so
                       rewind it to the from-tile for the tween's benefit. */
                    if (data.type === 'displace-anim' && _ewMirrorView()) {
                        var dispUnit = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (dispUnit && data.steps && data.steps.length > 0) {
                            var _showDisp = true;
                            if (st.fogOfWar && dispUnit.player !== NET.myPlayer
                                && typeof window._isTileVisibleToViewer === 'function') {
                                // Enemy slide under fog: show it if ANY point of
                                // the ride is visible (short paths — no trimming).
                                _showDisp = window._isTileVisibleToViewer(data.fromX, data.fromY);
                                for (var _dvi = 0; _dvi < data.steps.length && !_showDisp; _dvi++) {
                                    _showDisp = window._isTileVisibleToViewer(
                                        Math.round(data.steps[_dvi].x), Math.round(data.steps[_dvi].y));
                                }
                            }
                            if (_showDisp && typeof window.animateDisplacementPath === 'function') {
                                var _savedDX = dispUnit.x, _savedDY = dispUnit.y, _savedDZ = dispUnit.z;
                                dispUnit.x = data.fromX;
                                dispUnit.y = data.fromY;
                                window.animateDisplacementPath(dispUnit, data.fromX, data.fromY,
                                    data.steps, data.perStepMs || 120, { delayMs: data.delayMs || 0, stagger: !!data.stagger, knock: data.knock || null, charge: !!data.charge,
                                        escStyle: data.escStyle || null, escHide: !!data.escHide });
                                dispUnit.x = _savedDX;
                                dispUnit.y = _savedDY;
                                dispUnit.z = _savedDZ;
                            }
                        }
                    }

                    if (data.type === 'collision-fx' && _ewMirrorView()) {
                        var _cfxVisible = true;
                        if (st.fogOfWar && typeof window._isTileVisibleToViewer === 'function') {
                            _cfxVisible = window._isTileVisibleToViewer(data.x, data.y);
                        }
                        if (_cfxVisible && typeof window.playCollisionImpactFx === 'function') {
                            // sfx + floating text arrive on their own relays —
                            // replay only the shake + impact spark here.
                            window.playCollisionImpactFx(data.x, data.y, data.kind, {
                                delayMs: data.delayMs || 0, muteSfx: true, muteText: true, remote: true,
                                dx: data.dx || 0, dy: data.dy || 0, z: data.z != null ? data.z : undefined
                            });
                        }
                    }

                    if (data.type === 'opp-banner' && _ewMirrorView()) {
                        var _obSeen = !(st && st.fogOfWar) || typeof window._isTileVisibleToViewer !== 'function'
                            || window._isTileVisibleToViewer(data.x, data.y);
                        if (_obSeen && typeof showCombatBanner === 'function') showCombatBanner(data.title, data.subtitle, 'opp-attack');
                    }

                    if (data.type === 'strike-leap' && _ewMirrorView()) {
                        var leapUnit = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (leapUnit) {
                            var _showLeap = true;
                            if (st.fogOfWar && leapUnit.player !== NET.myPlayer) {
                                var _lfog = typeof window._isTileVisibleToViewer === 'function' ? window._isTileVisibleToViewer : null;
                                _showLeap = _lfog ? (_lfog(leapUnit.x, leapUnit.y) || _lfog(data.tx, data.ty)) : true;
                            }
                            if (_showLeap) {
                                /* window.animateStrikeLeap is the UNWRAPPED
                                   battle.js fn (it builds the on-arrival clip
                                   from opts.clip and routes to ThreeAnim) */
                                var _lopts = null;
                                if (data.opts) {
                                    _lopts = {};
                                    if (data.opts.leapMs > 0) _lopts.leapMs = data.opts.leapMs;
                                    if (data.opts.holdMs > 0) _lopts.holdMs = data.opts.holdMs;
                                    if (data.opts.returnMs > 0) _lopts.returnMs = data.opts.returnMs;
                                    if (data.opts.arcScale != null) _lopts.arcScale = data.opts.arcScale;
                                    if (data.opts.stopShort > 0) _lopts.stopShort = data.opts.stopShort;
                                    if (data.opts.targetId != null) _lopts.targetId = data.opts.targetId;
                                    if (data.opts.clip) _lopts.clip = true;
                                    if (data.opts.stay) _lopts.stay = true;
                                }
                                if (typeof window.animateStrikeLeap === 'function') {
                                    window.animateStrikeLeap(leapUnit, data.tx, data.ty, _lopts);
                                } else if (window.ThreeAnim && window.ThreeAnim.isActive()) {
                                    window.ThreeAnim.strikeLeap(leapUnit, data.tx, data.ty, _lopts);
                                }
                            }
                        }
                    }

                    if (data.type === 'clip-travel' && _ewMirrorView() && data.opts) {
                        var _ctU = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (_ctU) {
                            var _ctShow = true;
                            if (st.fogOfWar && _ctU.player !== NET.myPlayer && typeof window._isTileVisibleToViewer === 'function') {
                                _ctShow = window._isTileVisibleToViewer(data.opts.fromX, data.opts.fromY)
                                    || window._isTileVisibleToViewer(Math.round(data.tx), Math.round(data.ty));
                            }
                            var _ctFn = window._ewOrigAnimateClipTravel
                                || (window.ThreeAnim && window.ThreeAnim.clipTravel ? function(u, x, y, o) { return window.ThreeAnim.clipTravel(u, x, y, o); } : null);
                            if (_ctShow && _ctFn) {
                                var _cto = { fromX: data.opts.fromX, fromY: data.opts.fromY, oneWay: !!data.opts.oneWay };
                                if (data.opts.fromZ != null) _cto.fromZ = data.opts.fromZ;
                                if (data.opts.toZ != null) _cto.toZ = data.opts.toZ;
                                if (data.opts.stopShort > 0) _cto.stopShort = data.opts.stopShort;
                                if (data.opts.targetId != null) _cto.targetId = data.opts.targetId;
                                if (data.opts.waitMs > 0) _cto.waitMs = data.opts.waitMs;
                                if (data.opts.fallbackMs > 0) _cto.fallbackMs = data.opts.fallbackMs;
                                _ctFn(_ctU, data.tx, data.ty, _cto);
                            }
                        }
                    }

                    if (data.type === 'rider-fx' && _ewMirrorView() && typeof window.playSpellRiderFx === 'function') {
                        var _rfShow = true;
                        if (st && st.fogOfWar && typeof window._isTileVisibleToViewer === 'function') {
                            var _rfFog = window._isTileVisibleToViewer;
                            if (data.kind === 'shot' || data.kind === 'bounce') {
                                var _rfC = st.units ? st.units.find(function(u) { return u.id === (data.kind === 'bounce' ? data.fromId : data.casterId); }) : null;
                                var _rfT = st.units ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                                _rfShow = !!((_rfC && _rfFog(_rfC.x, _rfC.y)) || (_rfT && _rfFog(_rfT.x, _rfT.y)));
                            } else {
                                _rfShow = data.x != null && _rfFog(data.x, data.y);
                            }
                        }
                        if (_rfShow) {
                            window.playSpellRiderFx(data.kind, {
                                remote: true, casterId: data.casterId, targetId: data.targetId, fromId: data.fromId, spellId: data.spellId,
                                x: data.x, y: data.y, r: data.r, flyMs: data.flyMs
                            });
                        }
                    }

                    if (data.type === 'basic-shot' && _ewMirrorView()) {
                        var _bsU = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        var _bsT = st && st.units ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                        if (!_bsT && data.targetId == null && data.toX != null) _bsT = { id: null, x: data.toX, y: data.toY, z: data.toZ != null ? data.toZ : undefined };   // the Cube
                        if (_bsU && _bsT && typeof window.playBasicAttackShot === 'function') {
                            var _bsShow = true;
                            if (st.fogOfWar) {
                                var _bfog = typeof window._isTileVisibleToViewer === 'function' ? window._isTileVisibleToViewer : null;
                                _bsShow = _bfog ? (_bfog(_bsU.x, _bsU.y) || _bfog(_bsT.x, _bsT.y)) : true;
                            }
                            if (_bsShow) {
                                window.playBasicAttackShot(_bsU, _bsT,
                                    { mode: 'shot', kind: data.kind, bolt: data.bolt || null, proj: data.proj || null },
                                    data.flyMs || 0);
                            }
                        }
                    }

                    if (data.type === 'unit-flash' && _ewMirrorView()) {
                        var _ufU = st && st.units ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                        if (_ufU && !_ufU.dead && window._ewFlashFromHost) window._ewFlashFromHost(_ufU.id, data.kind);
                    }

                    if (data.type === 'sfx' && _ewMirrorView()) {
                        if (data.key && typeof window.playSfx === 'function') {
                            window.playSfx(data.key);
                        }
                    }

                    /* Sky-throw grab: replay the lift-and-hold (+ saucer for the
                       grey beam) on the guest. Fog gate on the VICTIM's tile —
                       a hidden enemy's grab must not telegraph its position. */
                    if (data.type === 'sky-grab-fx' && _ewMirrorView()) {
                        var _sgT = st && st.units ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                        var _sgVis = _sgT && (!st.fogOfWar || typeof window._isTileVisibleToViewer !== 'function'
                            || window._isTileVisibleToViewer(_sgT.x, _sgT.y));
                        if (_sgT && _sgVis && typeof window.playSkyGrabFx === 'function') {
                            var _sgC = st.units.find(function(u) { return u.id === data.casterId; }) || null;
                            window.playSkyGrabFx(_sgC, _sgT, {
                                id: data.spellId, spellType: data.spellType, carryHeight: data.carryHeight
                            });
                        }
                    }

                    /* Sky-throw fling / beam-carry: replay the flight so the
                       guest sees the body travel instead of a sync teleport.
                       Cosmetic impact only — positions/damage arrive via
                       state-sync. Visible if either endpoint is in view. */
                    if (data.type === 'sky-throw-fx' && _ewMirrorView()) {
                        var _stT = st && st.units ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                        var _stVis = !st || !st.fogOfWar || typeof window._isTileVisibleToViewer !== 'function'
                            || window._isTileVisibleToViewer(data.fromX, data.fromY)
                            || window._isTileVisibleToViewer(data.toX, data.toY);
                        if (_stT && _stVis && typeof window.playSkyThrowFx === 'function') {
                            window.playSkyThrowFx(_stT, data.fromX, data.fromY, data.toX, data.toY, {
                                id: data.spellId, spellType: data.spellType, carryHeight: data.carryHeight
                            }, {
                                onImpact: function() {
                                    if (typeof window.shakeBoard === 'function') window.shakeBoard('normal');
                                }
                            });
                        }
                    }

                    /* Storm lightning: replay the thunderstorm bolt on the
                       victim's tile — fog-gated so a strike inside the fog
                       doesn't pinpoint a hidden unit. */
                    if (data.type === 'quake-shake-fx' && _ewMirrorView() && typeof window.playQuakeShake === 'function') {
                        window.playQuakeShake();
                    }

                    if (data.type === 'storm-lightning-fx' && _ewMirrorView()) {
                        var _slVis = !st || !st.fogOfWar || typeof window._isTileVisibleToViewer !== 'function'
                            || window._isTileVisibleToViewer(data.x, data.y);
                        if (_slVis && typeof window.playStormLightningFx === 'function') {
                            window.playStormLightningFx(data.x, data.y);
                        }
                    }

                    /* Vortex fling: replay the tornado/hurricane lift-spin-hurl
                       so the guest sees the body fly instead of a sync snap.
                       Cosmetic only — damage/position arrive via state-sync.
                       Visible if either endpoint is in view. */
                    if (data.type === 'vortex-fling-fx' && _ewMirrorView()) {
                        var _vfT = st && st.units ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                        var _vfVis = !st || !st.fogOfWar || typeof window._isTileVisibleToViewer !== 'function'
                            || window._isTileVisibleToViewer(data.fromX, data.fromY)
                            || window._isTileVisibleToViewer(data.toX, data.toY);
                        if (_vfT && _vfVis && typeof window.playVortexFlingFx === 'function') {
                            window.playVortexFlingFx(_vfT, data.fromX, data.fromY, data.toX, data.toY, data.kind, {});
                        }
                    }

                    if (data.type === 'vfx3d' && _ewMirrorView()) {
                        // Fog gate: skip spell VFX whose every anchor point is
                        // hidden in the fog (a fireball flashing inside the fog
                        // pinpoints the hidden caster/fight).
                        var _vfxVisible = true;
                        if (st && st.fogOfWar && typeof window._isTileVisibleToViewer === 'function') {
                            var _vp = data.params || {};
                            var _pts = [];
                            if (_vp.tx !== undefined) _pts.push([_vp.tx, _vp.ty]);
                            if (_vp.fromX !== undefined) _pts.push([_vp.fromX, _vp.fromY]);
                            if (_vp.toX !== undefined) _pts.push([_vp.toX, _vp.toY]);
                            if (_vp.casterX !== undefined) _pts.push([_vp.casterX, _vp.casterY]);
                            if (_vp.hitTiles) for (var _hi = 0; _hi < _vp.hitTiles.length; _hi++) _pts.push([_vp.hitTiles[_hi].x, _vp.hitTiles[_hi].y]);
                            if (_pts.length > 0) {
                                _vfxVisible = false;
                                for (var _pi = 0; _pi < _pts.length; _pi++) {
                                    if (window._isTileVisibleToViewer(_pts[_pi][0], _pts[_pi][1])) { _vfxVisible = true; break; }
                                }
                            }
                            /* THE SPIKE TRAP (2026-10-27): a trap that springs on the guest's OWN unit shows on its own screen — the
                               relay beats the state-sync that moves the unit there, so the tile still reads fogged here (the host
                               already gated the relay on the true board, see the 'vfx3d' case of the guest-view filter) */
                            if (!_vfxVisible && _vp.uid && st.units) {
                                var _vU = st.units.find(function (u) { return u && u.id === _vp.uid; });
                                if (_vU && _vU.player === _myPlayer()) _vfxVisible = true;
                            }
                        }
                        if (_vfxVisible && typeof VFX3D !== 'undefined' && typeof VFX3D.fire === 'function') {
                            try {
                                VFX3D.fire(data.phase, data.spellId, data.params || {});
                            } catch (e) {  }
                        }
                    }

                    /* Cosmetic VFX siblings (heals/buffs/dashes/projectiles/
                       beams/aoe…) — fog-gate on the fn's anchor tiles, then
                       replay. The guest's own wrapper re-runs but its emit is
                       host-gated, so nothing loops back. */
                    if (data.type === 'vfx3d-x' && _ewMirrorView()) {
                        var _xArgs = data.args || [];
                        var _xAnch = (window._VFXX_ANCHORS || {})[data.fn];
                        var _xVis = true;
                        if (st && st.fogOfWar && _xAnch && typeof window._isTileVisibleToViewer === 'function') {
                            _xVis = false;
                            for (var _xi = 0; _xi < _xAnch.length; _xi++) {
                                var _ax = _xArgs[_xAnch[_xi][0]], _ay = _xArgs[_xAnch[_xi][1]];
                                if (typeof _ax === 'number' && typeof _ay === 'number'
                                    && window._isTileVisibleToViewer(_ax, _ay)) { _xVis = true; break; }
                            }
                        }
                        if (_xVis && typeof VFX3D !== 'undefined'
                            && typeof VFX3D[data.fn] === 'function'
                            && (window._VFXX_ANCHORS || {})[data.fn]) {
                            try { VFX3D[data.fn].apply(VFX3D, _xArgs); } catch (e) {}
                        }
                    }

                    /* Support "gift" camera (heal/buff on an ally, deploys,
                       zones): replay the two-beat shot. Fog gating runs
                       inside the shot against THIS viewer's vision. */
                    if (data.type === 'playout-hold' && _ewMirrorView() && typeof window._ewHoldPlayout === 'function') {
                        try { window._ewHoldPlayout(data.ms); } catch (e) {}
                    }

                    if (data.type === 'support-cine' && _ewMirrorView()) {
                        try {
                            var _scU = (typeof window.unitFromId === 'function') ? window.unitFromId(data.casterId) : null;
                            if (!_scU) _scU = { x: data.cx, y: data.cy, player: data.casterPlayer || 1, id: data.casterId };
                            /* THE DODGE READS (2026-11-03): beat 1 is on the tile the host cast from — an escape's state-sync can
                               land the guest's copy on the landing first (a stand-in reads the start tile, the rest is the unit) */
                            else if (data.landId != null && data.landId === _scU.id && Number.isFinite(data.cx) && (_scU.x !== data.cx || _scU.y !== data.cy)) {
                                var _scReal = _scU; _scU = Object.create(_scReal);
                                _scU.x = data.cx; _scU.y = data.cy; if (data.cz != null) _scU.z = data.cz;
                            }
                            var _scT = (data.tgtId != null && typeof window.unitFromId === 'function')
                                ? window.unitFromId(data.tgtId) : null;
                            if (!_scT) _scT = { x: data.tx, y: data.ty };
                            if (data.landId != null && _scT.id == null && typeof window.unitFromId === 'function') {
                                var _scL = window.unitFromId(data.landId);
                                if (_scL) _scT._landUnit = _scL;
                            }
                            var _scOpts = {};
                            if (data.travelMs > 0) _scOpts.travelMs = data.travelMs;
                            if (data.spellName) _scOpts.spellName = data.spellName;
                            if (data.spellId) _scOpts.spellId = data.spellId;
                            if (typeof window._playSupportCineShot === 'function') {
                                window._playSupportCineShot(_scU, _scT, _scOpts);
                            }
                        } catch (e) {}
                    }

                    /* Self-cast hero shot / focus pan for every other
                       non-offensive cast. Same viewer-side fog gating. */
                    if (data.type === 'spell-focus-cam' && _ewMirrorView()) {
                        try {
                            var _sfU = (typeof window.unitFromId === 'function') ? window.unitFromId(data.casterId) : null;
                            if (!_sfU) _sfU = { x: data.cx, y: data.cy, player: data.casterPlayer || 1, id: data.casterId };
                            var _sfOpts = {};
                            if (data.spellName) _sfOpts.spellName = data.spellName;
                            if (data.spellId) _sfOpts.spellId = data.spellId;
                            if (typeof window._spellFocusCamera === 'function') {
                                window._spellFocusCamera(_sfU, data.tx, data.ty, _sfOpts);
                            }
                        } catch (e) {}
                    }

                    /* Entropy Strike: replay the FULL team-attack cinematic
                       (banner, caster cut-in panels, sigils, per-enemy
                       strikes, whiteout) on the guest. Cosmetic only — no
                       applyHit, damage arrives via state-sync; sfx muted
                       because the host's 'sfx' relay already carries them.
                       Fog gating happens inside _ewsPlayCinematic per
                       anchor, against THIS viewer's visible-tile set. */
                    /* ☠ The finisher replay (2026-09-19): the executioner + the
                       victim by id, the director resolved from the executioner's
                       race on THIS screen; fog-gated inside _finPlayCinematic. */
                    if (data.type === 'finisher-cine' && _ewMirrorView()) {
                        try {
                            var _fcU = (st && st.units) ? st.units.find(function(u) { return u.id === data.unitId; }) : null;
                            var _fcT = (st && st.units) ? st.units.find(function(u) { return u.id === data.targetId; }) : null;
                            if (_fcU && _fcT && !st.winner && typeof window._finPlayCinematic === 'function') {
                                window._finPlayCinematic(_fcU, _fcT, { applyHit: null, mute: true, remote: true, finisherId: data.finisherId || null });
                            }
                        } catch (e) { /* cosmetic replay must never break the sync */ }
                    }
                    if (data.type === 'entropy-cine' && _ewMirrorView()) {
                        try {
                            var _ecFind = function(id) {
                                return (st && st.units) ? st.units.find(function(u) { return u.id === id; }) : null;
                            };
                            var _ecUnit = _ecFind(data.unitId);
                            var _ecTargets = (data.targetIds || []).map(_ecFind).filter(Boolean);
                            var _ecAllies = (data.allyIds || []).map(_ecFind).filter(Boolean);
                            if (_ecUnit && !st.winner && typeof window._ewsPlayCinematic === 'function') {
                                window._ewsPlayCinematic(_ecUnit, _ecTargets, _ecAllies, {
                                    applyHit: null, mute: true, remote: true,
                                    strikeType: data.strikeType || null
                                });
                            }
                        } catch (e) { /* cosmetic replay must never break the sync */ }
                    }

                    /* Combo dual-tech cinematic: replay the manga cut-in
                       page + converge streams + impact signature with the
                       host's beat timings. The combo def is looked up from
                       the guest's own registry (same data.js); panels and
                       every 3D anchor are fog-gated viewer-side inside the
                       presentation. Damage/floaters arrive via sync. */
                    if (data.type === 'combo-cine' && _ewMirrorView()) {
                        try {
                            var _cchFind = function(id) {
                                return (st && st.units) ? st.units.find(function(u) { return u.id === id; }) : null;
                            };
                            var _cchI = _cchFind(data.initiatorId);
                            var _cchP = _cchFind(data.partnerId);
                            var _cchT = _cchFind(data.targetId);
                            var _cchLookup = (typeof getComboForUnits === 'function') ? getComboForUnits
                                : ((window.GAME && window.GAME.getComboForUnits) || window.getComboForUnits || null);
                            var _cchCombo = (_cchI && _cchP && _cchLookup) ? _cchLookup(_cchI, _cchP) : null;
                            if (_cchI && _cchP && _cchT && _cchCombo && !st.winner
                                && typeof window._comboPlayPresentation === 'function') {
                                var _cchTim = data.T || {};
                                window._comboPlayPresentation(_cchI, _cchP, _cchT, _cchCombo, {
                                    ccOK: !!_cchTim.ccOK,
                                    sourceHold: _cchTim.sourceHold,
                                    launchAt: _cchTim.launchAt, hitAt: _cchTim.hitAt,
                                    hitGap: _cchTim.hitGap, projMs: _cchTim.projMs,
                                    hits: _cchTim.hits || 1,
                                    mute: true, remote: true
                                });
                            }
                        } catch (e) { /* cosmetic replay must never break the sync */ }
                    }

                    if (data.type === 'pickup-dialog' && _ewMirrorView()) {
                        if (st) {
                            st.uiDialog = {
                                type: 'pickupDecision',
                                unitId: data.unitId,
                                event: data.event,
                                kindLabel: data.kindLabel,
                                badgeLabel: data.badgeLabel,
                                onConfirm: function() {
                                    st.uiDialog = null;
                                    if (typeof window.render === 'function') window.render();
                                    NET.socket.emit('relay', { matchId: NET.matchId,
                                        type: 'pickup-response',
                                        decision: 'confirm'
                                    });
                                },
                                onCancel: function() {
                                    st.uiDialog = null;
                                    if (typeof window.render === 'function') window.render();
                                    NET.socket.emit('relay', { matchId: NET.matchId,
                                        type: 'pickup-response',
                                        decision: 'cancel'
                                    });
                                }
                            };
                            if (typeof window.render === 'function') window.render();
                        }
                    }

                    if (data.type === 'pickup-response' && NET.role === 'host') {
                        if (st && st._pendingRemotePickup) {
                            var pending = st._pendingRemotePickup;
                            st._pendingRemotePickup = null;
                            if (data.decision === 'confirm' && typeof pending.onPickUp === 'function') {
                                pending.onPickUp();
                            } else if (typeof pending.onLeave === 'function') {
                                pending.onLeave();
                            }
                            if (typeof window._broadcastState === 'function') window._broadcastState();
                        }
                    }
            };

            /* Exposed for the MATCH REPLAY recorder/player (bottom of file) —
               they live outside this closure but must share the exact same
               serialize/deserialize logic the online mirror uses. */
            window._ewSerializeState = function() { return _serializeState(); };
            window._ewDeserializeInto = function(target, s) { return _deserializeInto(target, s); };

            /* ── STATE CHECKSUM (desync / anomaly detection) ────────────────
               Cheap FNV-1a hash over the gameplay-relevant slice of state:
               every unit's identity/position/resources plus round /
               activePlayer / matchKills. The HOST stamps it on each
               state-sync (_csum + _csumSeq, added AFTER the dedup check so
               the ever-changing seq can't defeat it); the GUEST recomputes
               it from its own state AFTER applying that sync and reports it
               back via relay {type:'state-checksum'}. The SERVER compares
               the pair and logs mismatches to console + the replay file
               (LOG-ONLY — no forfeits until the false-positive rate is
               known; see server.js relay handler). Per-viewer keys (UI,
               fog, camera) are deliberately excluded — they differ between
               host and guest by design. Every field read here rides
               state-sync verbatim (units wholesale, round/activePlayer/
               matchKills scalars), so host and guest hash identical values. */
            function _ewStateChecksum(st, units) {
                if (!st || !st.units) return null;
                /* units: the list to hash — the HOST passes the units AS SENT (THE GUEST'S VIEW masks fogged enemies),
                   so both ends hash the same values */
                if (!Array.isArray(units)) units = st.units;
                var parts = [];
                for (var i = 0; i < units.length; i++) {
                    var u = units[i];
                    if (!u) continue;
                    if (u._netAt) parts.push(u.id, u.player, GV_HIDDEN_XY, GV_HIDDEN_XY, 0, u.hp, u.mp, u.ap, u.dead ? 1 : 0);   // THE GUEST'S VIEW: placed by a beat, sent masked
                    else parts.push(u.id, u.player, u.x, u.y, u.z, u.hp, u.mp, u.ap, u.dead ? 1 : 0);
                }
                parts.push('R', st.round, 'A', st.activePlayer);
                var mk = st.matchKills;
                if (mk) parts.push('K', mk[1] || 0, mk[2] || 0);
                var str = parts.join('|');
                var h = 0x811c9dc5;
                for (var j = 0; j < str.length; j++) {
                    h ^= str.charCodeAt(j);
                    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
                }
                return ('0000000' + h.toString(16)).slice(-8);
            }
            window._ewStateChecksum = _ewStateChecksum;

            /* Cycle-safe JSON for the host snapshot. A whole-object back
               reference planted on state (2026-09-12: applyDamageToUnit
               stored the ATTACKER UNIT as target._lastDamageSource, so two
               units trading blows made state.units cyclic) turned every
               JSON.stringify in _broadcastState into "TypeError: cyclic
               object value" — caught, logged, and the guest never received
               another snapshot: both players sat with no action menu until
               the tab was closed. The replacer keeps a stack of the objects
               currently being written (its ancestors), drops a value that is
               already on that stack (a true cycle — SHARED references that are
               not ancestors are kept intact) and warns ONCE per key so the
               root cause is named in the console instead of the sync dying.
               _ewSafeStringify.dropped counts the drops of the last call so
               the caller can re-parse a clean copy before socket.io (which
               would choke on the same cycle) sees the object. */
            var _safeStringifyWarned = {};
            function _ewSafeStringify(obj) {
                _ewSafeStringify.dropped = 0;
                /* THE FAST PATH (2026-10-07, online frame rate): the native stringify first — the replacer below runs a JS
                   call and an ancestor-stack scan on EVERY value of a ~100 KB snapshot, up to 20 times a second on the host.
                   Only a snapshot that really holds a cycle (the native call throws) pays for the guarded walk. */
                try { return JSON.stringify(obj); } catch (e) { if (!(e instanceof TypeError)) throw e; }
                var stack = [];
                return JSON.stringify(obj, function(key, value) {
                    if (value && typeof value === 'object') {
                        while (stack.length && stack[stack.length - 1] !== this) stack.pop();
                        if (stack.indexOf(value) !== -1) {
                            _ewSafeStringify.dropped++;
                            if (!_safeStringifyWarned[key]) {
                                _safeStringifyWarned[key] = 1;
                                console.warn('[NET] Dropped a cyclic reference from the state snapshot at key "' + key + '" — a whole object was stored on state where an id belongs; fix the writer.');
                            }
                            return undefined;
                        }
                        stack.push(value);
                    }
                    return value;
                });
            }
            window._ewSafeStringify = _ewSafeStringify;

            function _serializeState() {
                var st = window._gameState;
                if (!st) return null;
                var s = {};
                var skip = {
                    _aiSafetyTimer: 1,
                    currentMusic: 1,
                    _remoteAction: 1,

                    /* volume sliders are per-viewer — the host's mix must
                       never stomp the guest's */
                    musicVolume: 1,
                    sfxVolume: 1,
                    ambienceVolume: 1,
                    /* THE SAVED SETTINGS (2026-11-03): the pause menu's own display picks are per-viewer
                       and saved per device — the host's must never stomp the guest's */
                    cinematicActionCam: 1,
                    cinematicMode: 1,
                    animationsDisabled: 1,
                    nametagMode: 1,
                    particleSettings: 1,

                    /* EACH SEAT'S OWN CAMERA + POINTER (12-29, job 05): the host's hand zoom, drag and hover rode every
                       snapshot, so a guest's own zoom was thrown away at each one and a host holding a drag stopped the
                       guest's camera. Nothing here is a rule; the guest keeps its own (same keys in _guestUIKeys). */
                    _userPanning: 1, _userOrbiting: 1, userZoomScale: 1, _fullMapOverview: 1, _deferredTurnPanUnitId: 1,
                    cameraMode: 1, dioramaCamZ: 1, cameraDisabled: 1, _effectiveCamZ: 1, _camFocalPxX: 1,
                    _camFocalPxY: 1, _moveHoverActive: 1, _moveHoverKey: 1, _hoverZ: 1, _suppressHoverPreviewUntil: 1,
                    selectedPanelFlash: 1, paintPreview: 1, builderSelectedPlayer: 1, builderSelectedSlot: 1, copiedUnitBuild: 1,
                    selectedUnitId: 1,
                    focusedUnitId: 1,
                    hoverUnitId: 1,
                    actionMode: 1,
                    actionMenuView: 1,
                    selectedTool: 1,
                    pendingTarget: 1,
                    comboPartner: 1,
                    _buildTool: 1,
                    /* quick-menu anchors (enemy/ally card, tile card) are
                       per-viewer UI — syncing them let the host's state stomp
                       the guest's open quick menu on every heartbeat */
                    _enemyActionTargetId: 1,
                    _tileActionTarget: 1,
                    _skyThrowDestKey: 1,
                    /* two-click casts (wave B): the first pick is per-viewer
                       aiming UI — the guest's own pick must survive the sync */
                    _spellPick1: 1,
                    _tunePick: 1, _bpPick: 1,   // Tune Frequency's picked frequency (mondo 10-29, C1): per-viewer menu pick, travels as the action's tuneTo
                    /* an AoE armed from a quick menu places with no target
                       list (hud.js _hrlgArmAoePlacement) — per-viewer UI */
                    _quickAoePlace: 1,
                    /* its CONFIRM / placement step and the quick menu it came from (right-click steps back) */
                    _quickAoeStage: 1,
                    _quickAoeFrom: 1,
                    /* the Tab spell-target cycle (battle.js) is per-viewer aiming UI, and its rows hold unit OBJECTS
                       (RULE #2: never ride a snapshot — Wipeout vs Cube matchup 2026-10-23) */
                    _spellCycleTargets: 1,
                    _spellCycleIndex: 1,
                    /* per-viewer: which one-shot achievements THIS client
                       already toasted this match — the host's list must not
                       block or reset the guest's */
                    _matchAchievements: 1,
                    _matchAchievementsKey: 1,
                    /* per-viewer: each seat records its own finished match (finalizeMatch → recordCompletedMatch). The
                       host's copy landed on the guest between its record and its result screen and greyed out the
                       guest's Export Last Match (online playtest 2026-10-23) */
                    lastCompletedMatch: 1,
                    matchHistory: 1,

                    aiPlayer: 1,
                    aiThinking: 1,

                    controllers: 1,
                    _preDevSimControllers: 1,

                    devAutoSim: 1,
                    devSimTimer: 1,
                    devSimSpeed: 1,
                    _devSimShowAnims: 1,
                    _preSimVisualPrefs: 1,
                    /* training match (instant CPU turns) is offline-only */
                    trainingMatch: 1,
                    storyLevel: 1,   // the story level is the host's build-time input (VS-CPU); online is scope 'all'
                    partyGauge: 1,   // THE GAUGE CARRIES (2026-09-23): a story fight's opening gauge — VS-CPU only
                    partyBag: 1,     // THE SHARED BAG (2026-09-21): a story fight's bag — VS-CPU only
                    _aiTurbo: 1,
                    _preTurboVisualPrefs: 1,

                    _fogAnchorUnitId: 1,
                    _fogRevealTiles: 1,

                    /* Mystery Dungeon interior flood-fill cache (a Set, and
                       recomputed per floor by _mdInsideTiles) — never synced. */
                    _mdInside: 1,
                    _mdInsideFloor: 1,
                    /* Mystery Dungeon lockstep clock (battle.js) — the dungeon
                       is VS-CPU/local only, but these are pure local turn-loop
                       bookkeeping and must never ride a snapshot. */
                    _mdTickBusy: 1,
                    _mdTickTs: 1,
                    _mdTravel: 1,
                    _mdInnerMove: 1,
                    _mdEorPending: 1,

                    showPlayer2Builder: 1,

                    uiDialog: 1,

                    _pendingRemotePickup: 1,
                    _guestResultShown: 1,
                    _guestBoardBuilt: 1,

                    _actionExecuting: 1,
                    /* Engine-side action bookkeeping — meaningless on the
                       guest (only the host drains the repeat queue) and
                       actively harmful when synced: the host's setTimeout
                       HANDLE stomped the guest's own watchdog id, so the
                       guest's clearTimeout released the wrong timer. */
                    _repeatQueue: 1,
                    _actionExecutingWatchdog: 1,

                    _walkAnimActive: 1,
                    _takeoffRiseFromZ: 1,

                    battleDialogueTimer: 1,
                    battleDialogueQueue: 1,

                    dioramaYawDeg: 1,
                    dioramaTiltDeg: 1,
                    cameraDisabled: 1,
                    _fullMapOverview: 1,
                    _fogCameraAllowed: 1
                };
                for (var key in st) {
                    if (!st.hasOwnProperty(key) || skip[key]) continue;
                    if ((key === 'hitFlashIds' || key === 'healFlashIds' || key === 'hitFlashKindById' || key === 'hitFlashSeq') && !window.EW_NO_HIT_SEQ) continue;   // the 'unit-flash' relay carries these
                    var val = st[key];
                    if (val instanceof Set) {
                        s[key] = {
                            _t: 'S',
                            v: Array.from(val)
                        };
                    } else if (val instanceof Map) {
                        /* Maps MUST be boxed like Sets: their entries are not
                           enumerable own properties, so the generic object
                           branch below flattens one to `{}` — and a bare {}
                           landing on e.g. state._monumentTiles makes the 3D
                           terrain builder throw on .get()/.has() EVERY FRAME
                           (renderFrame dies → the canvas freezes on its last
                           drawn image while DOM banners/VFX keep playing).
                           That was the replay's "units stuck standing like the
                           end screen", and it hit online guests too. */
                        s[key] = {
                            _t: 'M',
                            v: Array.from(val.entries())
                        };
                    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
                        var obj = {};
                        for (var k2 in val) {
                            if (!val.hasOwnProperty(k2)) continue;
                            if (val[k2] instanceof Set) obj[k2] = {
                                _t: 'S',
                                v: Array.from(val[k2])
                            };
                            else if (val[k2] instanceof Map) obj[k2] = {
                                _t: 'M',
                                v: Array.from(val[k2].entries())
                            };
                            else if (typeof val[k2] === 'function') continue;
                            else obj[k2] = val[k2];
                        }
                        s[key] = obj;
                    } else if (typeof val === 'function') {
                        continue;
                    } else {
                        s[key] = val;
                    }
                }
                return s;
            }

            /* Keyed dicts whose entries can be DELETED host-side (a body
               smashing a thin wall removes its edgeWalls record). The generic
               merge below only adds/overwrites keys — it never removes ones
               absent from the snapshot — so these must be replaced wholesale
               or the guest keeps phantom walls forever. */
            var _REPLACE_WHOLESALE = { edgeWalls: 1, burningTiles: 1, liquidSprings: 1, terrainTimers: 1 };   // liquidSprings: a spring that dries (or is raised dry) is deleted host-side; a stale guest copy drew a halo the host's rules never had. terrainTimers (2026-10-27): a 3-round change that ran out (or was painted back to the map's own ground) is deleted host-side; merged, the guest's tile menu kept its ⏳ forever

            /* state keys that MUST end up as real Maps. A recording made by an
               older build (or any snapshot that lost the boxing) carries them as
               a plain object — planting that on state is fatal, see the _t:'M'
               note in _serializeState — so they are always coerced back. */
            var _MAP_KEYS = { _monumentTiles: 1, _batTransformIds: 1 };

            /* Rehydrate a boxed collection. Applied at EVERY depth the
               serializer boxes at, including the wholesale-set path below —
               without that, state.foundByPlayer[1] lands as a raw
               {_t:'S',v:[…]} literal and every .has()/.add() on it throws. */
            function _unbox(v) {
                if (v && typeof v === 'object' && !Array.isArray(v)) {
                    if (v._t === 'S') return new Set(v.v || []);
                    if (v._t === 'M') return new Map(v.v || []);
                }
                return v;
            }

            function _toMap(val) {
                if (val instanceof Map) return val;
                if (val && typeof val === 'object' && !Array.isArray(val)) {
                    if (val._t === 'M') return new Map(val.v || []);
                    var m = new Map();
                    for (var mk in val) {
                        if (val.hasOwnProperty(mk)) m.set(mk, val[mk]);
                    }
                    return m;
                }
                return val;   /* null / undefined stay as-is (the "no monuments" case) */
            }

            function _deserializeInto(target, s) {
                for (var key in s) {
                    if (!s.hasOwnProperty(key) || key === '_matchId' || key === '_csumSeq' || key === '_onlineContext') continue;
                    var val = s[key];
                    if (_MAP_KEYS[key]) {
                        target[key] = _toMap(val);
                    } else if (val && typeof val === 'object' && (val._t === 'S' || val._t === 'M')) {
                        target[key] = _unbox(val);
                    } else if (val && typeof val === 'object' && !Array.isArray(val) && _REPLACE_WHOLESALE[key]) {
                        target[key] = val;
                    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
                        if (target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
                            for (var k2 in val) {
                                if (!val.hasOwnProperty(k2)) continue;
                                target[key][k2] = _unbox(val[k2]);
                            }
                        } else {
                            /* The key is absent locally (the replay baseline
                               deletes every key first) — rebuild it box-aware
                               instead of assigning the raw wire object. */
                            var fresh = {};
                            for (var k3 in val) {
                                if (!val.hasOwnProperty(k3)) continue;
                                fresh[k3] = _unbox(val[k3]);
                            }
                            target[key] = fresh;
                        }
                    } else {
                        target[key] = val;
                    }
                }
            }

            function _packClock(snapshot) {
                if (snapshot) snapshot._onlineContext = {
                    mapModeId: typeof activeGameMode === 'undefined' ? null : activeGameMode,
                    multiplayerMode: typeof activeMultiplayerMode === 'undefined' ? null : activeMultiplayerMode,
                    teamSize: typeof CONFIG === 'undefined' ? null : CONFIG.teamSize,
                    ranked: !!NET.ranked
                };
                if (snapshot && Number.isFinite(snapshot.startTime)) snapshot._matchElapsedMs = Math.max(0, Date.now() - snapshot.startTime);
                var clock = snapshot && snapshot.shotClock;
                if (!clock) return;
                var now = Date.now(), limit = Number(clock.limitSec) * 1000;
                var anchor = clock.pausedAt == null ? now : clock.pausedAt;
                var remaining = Math.max(0, Math.min(limit, limit - (anchor - clock.startedAt)));
                snapshot.shotClock = Object.assign({}, clock, { remainingMs: remaining,
                    startedAt: 0, pausedAt: (typeof window._ewShotClockCinematicPaused === 'function' && window._ewShotClockCinematicPaused()) ? 0 : null });
            }
            function _restoreOnlineContext(data) {
                if (!NET.online) return;
                var st = window._gameState, context = data._onlineContext;
                if (context) {
                    if (context.mapModeId && typeof GAME_MODES !== 'undefined' && GAME_MODES[context.mapModeId] &&
                        typeof activeGameMode !== 'undefined' && activeGameMode !== context.mapModeId && typeof applyGameMode === 'function')
                        applyGameMode(context.mapModeId, true);
                    if (context.multiplayerMode && typeof MULTIPLAYER_MODES !== 'undefined' && MULTIPLAYER_MODES[context.multiplayerMode])
                        activeMultiplayerMode = context.multiplayerMode;
                    if (Number.isInteger(context.teamSize) && context.teamSize > 0 && typeof CONFIG !== 'undefined') CONFIG.teamSize = context.teamSize;
                    NET.ranked = !!context.ranked;
                    NET.matchMapModeId = context.mapModeId;
                    NET.matchTeamSize = context.teamSize;
                    NET.matchRankedMode = context.multiplayerMode;
                }
                // Controllers are intentionally absent from snapshots. Restore
                // them explicitly after a page refresh so the guest stays a mirror.
                if (st && typeof CTRL !== 'undefined') {
                    var me = NET.role === 'host' ? 1 : 2;
                    NET.myPlayer = me;
                    st.controllers = st.controllers || {};
                    st.controllers[me] = CTRL.LOCAL;
                    st.controllers[me === 1 ? 2 : 1] = CTRL.REMOTE;
                    st.aiPlayer = -1;
                    st.devAutoSim = false;
                }
                if (NET._recovering) ['startOverlay', 'lobbyOverlay'].forEach(function(id) {
                    var el = document.getElementById(id);
                    if (el) { el.classList.add('hidden'); el.style.display = 'none'; el.style.pointerEvents = 'none'; }
                });
            }
            function _unpackClock(data) {
                if (data && Number.isFinite(data._matchElapsedMs)) {
                    /* startTime is half of the match IDENTITY key (matchNumber:
                       startTime) that the achievement commit guard, the live
                       tier popups, the records poll and the result screen all
                       key on. Re-deriving it from elapsed time moved it a few ms
                       on EVERY sync, so on the guest each 2s poll saw a "new
                       match", forgot what it had already popped and re-toasted
                       every crossed tier forever (worst on a fresh profile, where
                       tier I falls at once). Keep the guest's own value while it
                       is the same match and within a few seconds of the host's. */
                    var _fresh = Date.now() - Math.max(0, data._matchElapsedMs);
                    var _cur = window._gameState;
                    var _keep = _cur && Number.isFinite(_cur.startTime) && _cur.startTime > 0
                        && (data.matchNumber || 0) === (_cur.matchNumber || 0)
                        && Math.abs(_fresh - _cur.startTime) < 5000;
                    data = Object.assign({}, data, { startTime: _keep ? _cur.startTime : _fresh });
                    delete data._matchElapsedMs;
                }
                if (!data || !data.shotClock || !Number.isFinite(data.shotClock.remainingMs)) return data;
                var clock = data.shotClock, now = Date.now();
                var limit = Math.max(0, Number(clock.limitSec) * 1000);
                var remaining = Math.max(0, Math.min(limit, clock.remainingMs));
                var local = Object.assign({}, clock, { startedAt: now - (limit - remaining),
                    pausedAt: clock.pausedAt == null ? null : now });
                delete local.remainingMs;
                local._hostPaused = clock.pausedAt != null;
                return Object.assign({}, data, { shotClock: local });
            }

            /* ── THE LEAN SYNC (2026-10-07, mondo: "my friend was having frame rate issues when we played online … improve
               the performance of the game especially online") ──
               Every snapshot used to carry the WHOLE state (~115 KB on a 12×12 arena: the board grids, the voxel columns, the
               battle log twice, every unit) up to 20 times a second — the host stringified it, socket.io walked and stringified
               it again, and the guest parsed it, merged it and repainted the HUD for each one. Most of it never changes between
               two snapshots. A big top-level key (≥ LEAN_MIN bytes of JSON) whose JSON is the same as the copy last SENT is left
               out: the guest's merge (_deserializeInto) keeps every key a snapshot does not carry, so its copy simply stands.
               The full state goes out again on a new phase, round, match or result, every LEAN_FULL_MS (a lost packet heals
               itself), and after a match generation / recovery (NET._leanSent = null). Nothing changes on the guest side. */
            var LEAN_MIN = 1024, LEAN_FULL_MS = 3000;
            /* THE HIDDEN KEYS STAY ON THE HOST (2026-12-29, performance plan job 05: a whole match watched packet by packet). Every
               snapshot carried the tile of every Key nobody had found, with visibleTo {2:false} beside it: the guest's board
               hid it, one console line showed it, and Keys win an Arena. A Key the guest has not seen goes out with no tile,
               like a fogged enemy; so does a carried one of the other side's (its old tile is where it was dug up). Which tiles
               the host's side scanned or found Keys on stays home too, like THE SEARCH MAP. A decided match sends it all. */
            function _guestKeyFilter(s) {
                if (!s || window._ewDecided(window._gameState)) return;
                var gp = NET.myPlayer === 1 ? 2 : 1, mine = NET.myPlayer;
                ['scannedByPlayer', 'foundByPlayer'].forEach(function(k) {
                    if (!s[k] || typeof s[k] !== 'object') return;
                    var b = {};
                    b[gp] = s[k][gp] || { _t: 'S', v: [] };
                    b[mine] = { _t: 'S', v: [] };
                    s[k] = b;
                });
                if (!Array.isArray(s.hourglasses) || !s.hourglasses.length) return;
                var us = (window._gameState && window._gameState.units) || [];
                s.hourglasses = s.hourglasses.map(function(h) {
                    if (!h) return h;
                    if (h.carriedBy == null ? (h.visibleTo && h.visibleTo[gp])
                        : us.some(function(u) { return u && u.id === h.carriedBy && u.player === gp; })) return h;
                    return Object.assign({}, h, { x: GV_HIDDEN_XY, y: GV_HIDDEN_XY });
                });
            }
            function _guestTrapFilter(s) {
                /* THE SEARCH MAP (battle.js syncSearchMap): where the host's team searched stays on the host */
                if (s && s.searchedByPlayer && typeof s.searchedByPlayer === 'object') {
                    var _sgp = NET.myPlayer === 1 ? 2 : 1, _sb = {};
                    _sb[_sgp] = s.searchedByPlayer[_sgp] || { _t: 'S', v: [] };
                    _sb[NET.myPlayer] = { _t: 'S', v: [] };
                    s.searchedByPlayer = _sb;
                }
                _guestKeyFilter(s);
                if (!s || !Array.isArray(s.traps) || !s.traps.length) return;
                var gp = NET.myPlayer === 1 ? 2 : 1;
                s.traps = s.traps.filter(function(t) {
                    return t && (t.owner === gp || (t._revealedTo && t._revealedTo[gp]));
                });
            }

            /* ── THE GUEST'S VIEW (2026-10-21, PvP audit #3, the rest: mondo "start a new thread to work on the online
               sync") ──
               Every snapshot carried every unit's real tile, so an enemy hidden in the fog was one console line away on the
               guest. Now the HOST works out what the guest can see — the guest's own fog set (computeVisibleTiles for its
               player: team sight, wards, towers, doors, flares, smoke; a Blind / Jammed unit acting = its own sight only),
               the renderer's z-exact line of sight, and the rules' own sight test (isInVision, what every attack and spell
               checks) — and a living enemy the guest can neither see nor target goes out MASKED: every stat it had, but
               no tile (x = y = GV_HIDDEN_XY, off the board, never inside any fog set) and none of its remembered
               positions; `_netHidden` marks it. Off the board it can never draw, block a tile, be targeted or be framed
               on the guest, so the guest's screen is what it was. Fog OFF (Clash) or a decided match masks nothing.
               The dead are not masked (their grave already marks the spot). The checksum is taken over the units AS
               SENT, so the anti-desync check and the recovery handshake still agree. Enemy decoys in the fog go the
               same way (a copy reads as a unit). The relays that place a body (walks, jumps, shots, pushes, numbers)
               are trimmed host-side to what the guest's own fog gates would show — _ewGuestRelayFilter below. */
            var GV_HIDDEN_XY = -999;
            var _gvCache = { key: '', v: null };
            function _gvTileVis(v, x, y) {
                if (v.tiles.has(x + ',' + y)) return true;
                /* _isTileVisibleToViewer's vision-ward radius fallback, as the guest runs it */
                var st = window._gameState, W = st && st._visionWards;
                if (W && W.length) {
                    for (var i = 0; i < W.length; i++) {
                        var w = W[i];
                        if (w && w.player === v.gp && (Math.abs(w.x - x) + Math.abs(w.y - y)) <= (w.radius || 3)) return true;
                    }
                }
                return false;
            }
            function _gvKey(st, gp) {
                var k = [gp, st.round, st.activePlayer, st._blitzActiveUnitId || '', st.selectedUnitId || '', st._terrainVersion || 0,
                    st.edgeWalls ? Object.keys(st.edgeWalls).length : 0, Math.floor(Date.now() / 1000)];
                var us = st.units || [];
                for (var i = 0; i < us.length; i++) {
                    var u = us[i];
                    if (!u) continue;
                    k.push(u.id + ':' + u.x + ',' + u.y + ',' + u.z + (u.dead ? 'd' : '') + (u._dying ? 'y' : '')
                        + (u.status ? JSON.stringify(u.status) : '') + (u.wallVision ? 'w' : ''));
                }
                var z = st._activeZones || [];
                for (var j = 0; j < z.length; j++) if (z[j] && z[j].smokeConcealment) k.push('z' + z[j].x + ',' + z[j].y + ',' + (z[j].radius ?? 1) + ',' + z[j].ownerPlayer);
                if (st.wards) for (var a = 0; a < st.wards.length; a++) k.push('w' + st.wards[a].x + ',' + st.wards[a].y + ',' + st.wards[a].owner);
                if (st._visionWards) k.push('vw' + st._visionWards.length);
                if (st.doors) for (var b = 0; b < st.doors.length; b++) k.push('d' + st.doors[b].id + (st.doors[b].open ? 'o' : 's') + (st.doors[b].hp > 0 ? '' : 'x'));
                if (st.towers) k.push('t' + JSON.stringify(st.towers));
                var fr = st._flairRevealTiles && st._flairRevealTiles[gp];
                if (fr) k.push('f' + (fr.size != null ? fr.size : fr.length));
                return k.join('|');
            }
            /* The rules' sight (isInVision): what the guest may aim at. A Blind / Jammed unit acting = its own eyes. */
            function _gvRulesSee(st, gp, u) {
                if (typeof isInVision !== 'function') return false;
                var solo = (typeof fogSoloUnit === 'function') ? fogSoloUnit(gp) : null;
                var mine = solo ? [solo] : st.units.filter(function(m) { return m && !m.dead && !m._dying && m.player === gp; });
                for (var i = 0; i < mine.length; i++) {
                    if (isInVision(mine[i], u.x, u.y, u.z ?? null)) return true;
                }
                return false;
            }
            /* three-renderer _unitLosSeen for the guest's player (the fog set is 2D; this is the z-exact eye line) */
            function _gvLosSeen(st, gp, u) {
                if (typeof isVisionBlockedByTerrain !== 'function') return true;
                for (var i = 0; i < st.units.length; i++) {
                    var f = st.units[i];
                    if (!f || f.dead || f._dying || f.player !== gp) continue;
                    if (f.wallVision) return true;
                    if (!isVisionBlockedByTerrain(f.x, f.y, u.x, u.y, f.z ?? null, u.z ?? null)) return true;
                }
                var W = st._visionWards, pk = u.x + ',' + u.y;
                if (W) for (var j = 0; j < W.length; j++) {
                    var w = W[j];
                    if (w && w.player === gp && w.tiles && (w.tiles.has ? w.tiles.has(pk) : (w.tiles.indexOf && w.tiles.indexOf(pk) >= 0))) return true;
                }
                return false;
            }
            /* null = mask nothing (not the host, no fog, no fight, a result) */
            function _guestView() {
                var st = window._gameState;
                if (!NET.online || NET.role !== 'host' || !st || st.phase !== 'battle' || window._ewDecided(st) || !st.fogOfWar
                    || !Array.isArray(st.units) || typeof computeVisibleTiles !== 'function') return null;
                var gp = NET.myPlayer === 1 ? 2 : 1;
                var key = _gvKey(st, gp);
                if (_gvCache.v && _gvCache.key === key) return _gvCache.v;
                /* the guest's screen with its whole team's eyes (a superset of any one selection), without the host's own
                   viewer-only reveal flashes (_fogRevealTiles never syncs) */
                var tv = st.teamVision, fr = st._fogRevealTiles, tiles;
                st.teamVision = true; st._fogRevealTiles = null;
                try { tiles = computeVisibleTiles(gp); }
                catch (e) { console.warn('[NETMASK] fog set failed — masking every enemy this beat', e); tiles = new Set(); }
                finally { st.teamVision = tv; st._fogRevealTiles = fr; }
                var v = { gp: gp, tiles: tiles, hidden: {}, n: 0 };
                for (var i = 0; i < st.units.length; i++) {
                    var u = st.units[i];
                    if (!u || u.player === gp || u.dead) continue;
                    var seen = false;
                    try {
                        if (!(typeof isUnitConcealedFrom === 'function' && isUnitConcealedFrom(u, gp))) {
                            seen = (tiles.has(u.x + ',' + u.y) && _gvLosSeen(st, gp, u)) || _gvRulesSee(st, gp, u);
                        }
                    } catch (e) { seen = false; }
                    if (!seen) { v.hidden[u.id] = 1; v.n++; }
                }
                _gvCache.key = key; _gvCache.v = v;
                return v;
            }
            /* a hidden unit as the guest gets it: everything but where it is (a remembered tile or path is a position too) */
            var _GV_DROP = { x: 1, y: 1, z: 1, _dyingX: 1, _dyingY: 1, _deathTile: 1, _aiLastPos: 1, _aiRecentTiles: 1, _doorAttackOrigin: 1 };
            function _gvHasPos(v) {
                if (Array.isArray(v)) return v.length > 0 && !!v[0] && typeof v[0] === 'object' && ('x' in v[0] || 'tx' in v[0]);
                return ('x' in v && 'y' in v) || ('tx' in v && 'ty' in v);
            }
            function _gvMaskUnit(u) {
                var m = {};
                for (var k in u) {
                    if (!u.hasOwnProperty(k) || _GV_DROP[k]) continue;
                    var val = u[k];
                    if (typeof val === 'function') continue;
                    if (typeof val === 'number' && /[a-z_][XYZ]$/.test(k)) continue;          // fromX, _prevY …
                    if (val && typeof val === 'object' && _gvHasPos(val)) continue;            // a path, a tile, an origin
                    m[k] = val;
                }
                m.x = GV_HIDDEN_XY; m.y = GV_HIDDEN_XY; m.z = 0;
                m._netHidden = 1;
                return m;
            }
            /* the unit list as the guest gets it (the host's own array when nothing is hidden) */
            function _guestUnits(units, v) {
                if (!Array.isArray(units)) return units;
                if (!v || !v.n) return units;
                return units.map(function(u) { return (u && v.hidden[u.id]) ? _gvMaskUnit(u) : u; });
            }
            /* THE GUEST'S LOG (online playtest 2026-10-23: a fogged Bee Queen's "Swarm Signal: Bee Queen is quickened." and
               "Bee Queen lets out a War Cry! 1 allies within 2 tiles…", a fogged Anubis's "A Sandstorm forms at E12" — its
               own tile — and "Bee Queen's turn ends automatically" all reached the guest): every log line went out whole and
               only the guest's renderer judged it, against a board where the caster was already masked — and judged it
               again later, so a line could also turn up once its unit walked into view. The host now judges each line
               ONCE, as it first goes out, by the guest's own rule (battle.js _logVisible / _logFogVisible): another
               seat's private line is dropped, a line naming a unit the guest can't see (and none of its own) is dropped,
               a line naming a tile in its fog is dropped. A decided match sends the whole log, like the units. */
            var _gvLogCache = {};
            var _GV_COORD = /\b([A-Z])(\d{1,2})\b/g;
            function _gvLogShows(v, st, e) {
                if (e && typeof e === 'object' && Array.isArray(e.sn)) return e.sn.indexOf(v.gp) >= 0;   // battle.js addLog o.seats
                if (e && typeof e === 'object' && (e.v === 1 || e.v === 2)) return e.v === v.gp;
                /* PvP playtest 2026-11-09: the guest's own throw ("Cyborg hurls DOOR Agent 3 tiles to E8.") never reached it
                   when the landing sat in its fog. A line battle.js addLog tagged with the guest's seat (o.actor) is the
                   guest's own action: it always goes out, like the guest's own board shows the throw. */
                if (e && typeof e === 'object' && e.a && e.a === v.gp) return true;
                if (e && typeof e === 'object' && e.zn) return true;   // a zone's cast line (battle.js addLog o.zone): the guest's board draws every zone
                var msg = String(typeof e === 'string' ? e : (e && e.m) || '').replace(/<[^>]+>/g, '').replace(/[\uE000-\uE00F]/g, '');
                if (!msg) return true;
                var hidden = false, own = false, foe = false, us = st.units || [];
                for (var i = 0; i < us.length; i++) {
                    var u = us[i];
                    if (!u) continue;
                    var nm = typeof unitDisplayName === 'function' ? unitDisplayName(u) : u.name;
                    if (!nm || msg.indexOf(nm) < 0) continue;
                    if (u.player === v.gp) own = true;
                    else { foe = true; if (v.hidden[u.id]) hidden = true; }
                }
                if (hidden && !own) return false;
                /* PvP playtest 2026-11-09 F3: a blinded Barbarella's own "teleports from G6 to H8." never reached the guest — a
                   Blind unit doesn't see its own tiles. A line about the guest's own units only (no other seat's unit named)
                   tells it where its own units went, which its board shows anyway: no tile check (battle.js _logFogVisible,
                   the guest's own rule, never checks a tile on a line that names no enemy). */
                if (own && !foe) return true;
                var W = (typeof bw === 'function') ? bw() : 99, H = (typeof bh === 'function') ? bh() : 99, m;
                _GV_COORD.lastIndex = 0;
                while ((m = _GV_COORD.exec(msg)) !== null) {
                    var cx = m[1].charCodeAt(0) - 65, cy = parseInt(m[2], 10) - 1;
                    if (cx >= 0 && cx < W && cy >= 0 && cy < H && !_gvTileVis(v, cx, cy)) return false;
                }
                return true;
            }
            /* the kept flags of one live array, judged once per entry (a new array = a new match or a reset log) */
            function _gvLogKeep(key, arr, judge) {
                var C = _gvLogCache[key];
                /* a line the host moved up into the judged part (battle.js _logHoist / _logLift / _logPut a frame later:
                   the forced-move lines that wait for their hit) shifts every flag after it, so a hidden line could go
                   out under fog: when the last judged slot no longer holds the line judged there, judge it all again */
                var n = C ? C.keep.length : 0;
                if (!C || C.arr !== arr || n > arr.length || (n > 0 && arr[n - 1] !== C.last)) C = _gvLogCache[key] = { arr: arr, keep: [], last: null };
                for (var i = C.keep.length; i < arr.length; i++) {
                    var k = true;
                    try { k = judge(arr[i]); } catch (err) { k = false; }
                    C.keep.push(k);
                }
                C.last = arr.length ? arr[arr.length - 1] : null;
                return C.keep;
            }
            function _guestLogFilter(s, v) {
                var st = window._gameState;
                if (!s || !v || !st) return;
                var lines = st.logEntries;
                var judge = function(e) { return _gvLogShows(v, st, e); };
                var keep = Array.isArray(lines) ? _gvLogKeep('logEntries', lines, judge) : null;
                /* a zone cast by a unit the guest couldn't see goes out as its "Someone creates …" line, never the name */
                var anon = function(e) {
                    return (e && typeof e === 'object' && e.zs && Array.isArray(e.zh) && e.zh.indexOf(v.gp) >= 0) ? { m: e.zs, zn: 1 } : e;
                };
                if (keep && Array.isArray(s.logEntries)) s.logEntries = lines.filter(function(e, i) { return keep[i]; }).map(anon);
                if (Array.isArray(st._fullLogEntries) && Array.isArray(s._fullLogEntries)) {
                    var fk = _gvLogKeep('_fullLogEntries', st._fullLogEntries, judge);
                    s._fullLogEntries = st._fullLogEntries.filter(function(e, i) { return fk[i]; }).map(anon);
                }
                /* the text box's beats sit at a log index (`at`): a kept beat moves to the kept log's index */
                if (keep && Array.isArray(st.logDialogue) && Array.isArray(s.logDialogue)) {
                    var bk = _gvLogKeep('logDialogue', st.logDialogue, function(b) { return !b || _gvLogShows(v, st, { m: b.m }); });
                    var before = [0];
                    for (var i = 0; i < keep.length; i++) before.push(before[i] + (keep[i] ? 1 : 0));
                    var out = [];
                    st.logDialogue.forEach(function(b, j) {
                        if (!bk[j] || !b) return;
                        var at = Math.max(0, Math.min(keep.length, b.at | 0));
                        out.push(Object.assign({}, b, { at: before[at] }));
                    });
                    s.logDialogue = out;
                }
            }
            /* applies the view to a snapshot; returns the units list the checksum is taken over */
            function _guestViewFilter(s) {
                var st = window._gameState;
                var v = _guestView();
                var gu = _guestUnits(st && st.units, v);
                if (!s) return gu;
                if (Array.isArray(s.units)) s.units = gu;
                _guestLogFilter(s, v);
                if (v && Array.isArray(s._deployedObjects) && s._deployedObjects.length) {
                    s._deployedObjects = s._deployedObjects.filter(function(o) {
                        if (!o || !o.isDecoy || o.ownerPlayer === v.gp || !(o.hp > 0)) return true;
                        return _gvTileVis(v, o.x, o.y);
                    });
                }
                return gu;
            }
            window._ewGuestView = _guestView;

            /* THE GUEST'S VIEW for relays: the host sends what the guest's own fog gates (the _ewApplyRelay handlers
               below) would show, and no more. A relay those gates would show nothing of is DROPPED; a walk
               is trimmed to its visible stretch; a hit number in the fog keeps its value (the action shot's TOTAL DMG
               counts it) but loses its tile. When a shown beat involves a masked unit (a shot out of the fog at a unit
               the guest can see) the relay carries that unit's tile in `_at`, which the guest applies before playing it
               (the screen shows where it came from, as it always has). Recorder copies stay whole (_emit taps first). */
            function _gvUnit(id) {
                var st = window._gameState;
                if (id == null || !st || !st.units) return null;
                for (var i = 0; i < st.units.length; i++) if (st.units[i] && st.units[i].id === id) return st.units[i];
                return null;
            }
            window._ewGuestRelayFilter = function(data) {
                if (!data || typeof data !== 'object' || !data.type) return data;
                var v = null;
                try { v = _guestView(); } catch (e) { v = null; }
                if (!v) return data;
                var gp = v.gp, out = data, at = [];
                var tv = function(x, y) { return x != null && y != null && isFinite(x) && isFinite(y) && _gvTileVis(v, Math.round(x), Math.round(y)); };
                var uv = function(u) { return !!u && tv(u.x, u.y); };
                var enemy = function(u) { return !!u && u.player !== gp; };
                var masked = function(u) { return !!(u && v.hidden[u.id]); };
                var concealed = function(u) { return enemy(u) && typeof isUnitConcealedFrom === 'function' && isUnitConcealedFrom(u, gp); };
                /* (x, y, z) given: the tile the guest should put the body on — a walk out of the fog starts on its first
                   SEEN tile, never on the hidden one it left */
                var addAt = function(u, x, y, z) {
                    if (!masked(u)) return;
                    for (var i = 0; i < at.length; i++) if (at[i][0] === u.id) return;
                    at.push(x == null ? [u.id, u.x, u.y, u.z ?? 0] : [u.id, x, y, z ?? 0]);
                };
                var copy = function() { if (out === data) out = Object.assign({}, data); return out; };
                /* a two-ended move (jump, throw, fling, clip dash) with one end in the guest's fog: the hidden end
                   becomes the seen one, so its tile never rides along (the move plays in place there) */
                var pinEnds = function(fx, fy, fz, tx2, ty2, tz) {
                    var src = out === data ? data : out, fv = tv(src[fx], src[fy]), tvv = tv(src[tx2], src[ty2]);
                    if (fv === tvv) return;
                    var o = copy();
                    if (fv) { o[tx2] = o[fx]; o[ty2] = o[fy]; if (tz) o[tz] = o[fz]; }
                    else { o[fx] = o[tx2]; o[fy] = o[ty2]; if (fz) o[fz] = o[tz]; }
                };
                var u, t, i;
                try {
                    switch (data.type) {
                        case 'walk-anim': {
                            u = _gvUnit(data.unitId);
                            if (!enemy(u)) break;
                            if (concealed(u)) return null;
                            var full = [{ x: data.fromX, y: data.fromY, z: data.fromZ }].concat(data.path || []);
                            var first = -1, last = -1;
                            for (i = 0; i < full.length; i++) if (tv(full[i].x, full[i].y)) { if (first < 0) first = i; last = i; }
                            if (last < 0) return null;
                            var from = full[first];
                            var path = full.slice(first + 1, last + 1);
                            if (!path.length) return null;
                            copy(); out.fromX = from.x; out.fromY = from.y; out.fromZ = from.z ?? 0; out.path = path;
                            addAt(u, from.x, from.y, from.z);
                            break;
                        }
                        case 'jump-anim':
                            u = _gvUnit(data.unitId);
                            if (!enemy(u)) break;
                            if (concealed(u) || !(tv(data.fromX, data.fromY) || tv(data.toX, data.toY))) return null;
                            pinEnds('fromX', 'fromY', 'fromZ', 'toX', 'toY', 'toZ');
                            addAt(u, out.fromX, out.fromY, out.fromZ);
                            break;
                        case 'displace-anim': {
                            /* trimmed to the seen stretch like a walk: a hidden start or end tile never rides along */
                            u = _gvUnit(data.unitId);
                            if (!enemy(u)) break;
                            var dFull = [{ x: data.fromX, y: data.fromY }].concat(data.steps || []);
                            var dFirst = -1, dLast = -1;
                            for (i = 0; i < dFull.length; i++) if (tv(dFull[i].x, dFull[i].y)) { if (dFirst < 0) dFirst = i; dLast = i; }
                            if (dLast < 1) return null;
                            if (dFirst > 0 || dLast < dFull.length - 1) {
                                copy(); out.fromX = Math.round(dFull[dFirst].x); out.fromY = Math.round(dFull[dFirst].y);
                                out.steps = dFull.slice(dFirst + 1, dLast + 1);
                            }
                            break;
                        }
                        case 'unit-flash':
                            u = _gvUnit(data.unitId);
                            if (enemy(u) && !uv(u)) return null;
                            break;
                        case 'forced-fall-anim':
                            u = _gvUnit(data.unitId);
                            if (enemy(u) && !tv(data.x, data.y)) return null;
                            break;
                        case 'strike-leap':
                            u = _gvUnit(data.unitId);
                            if (!enemy(u)) break;
                            if (!(uv(u) || tv(data.tx, data.ty))) return null;
                            addAt(u); addAt(_gvUnit(data.opts && data.opts.targetId));
                            break;
                        case 'clip-travel':
                            u = _gvUnit(data.unitId);
                            if (!enemy(u) || !data.opts) break;
                            if (!(tv(data.opts.fromX, data.opts.fromY) || tv(data.tx, data.ty))) return null;
                            if (!tv(data.opts.fromX, data.opts.fromY)) {
                                copy(); out.opts = Object.assign({}, data.opts, { fromX: Math.round(data.tx), fromY: Math.round(data.ty) });
                                addAt(u, out.opts.fromX, out.opts.fromY, data.opts.toZ);
                            } else if (!tv(data.tx, data.ty)) { copy(); out.tx = data.opts.fromX; out.ty = data.opts.fromY; }
                            addAt(u); addAt(_gvUnit(data.opts.targetId));
                            break;
                        case 'basic-shot':
                            u = _gvUnit(data.unitId); t = _gvUnit(data.targetId);
                            if (!(uv(u) || (t ? uv(t) : tv(data.toX, data.toY)))) return null;
                            addAt(u); addAt(t);
                            break;
                        case 'rider-fx':
                            if (data.kind === 'shot' || data.kind === 'bounce') {
                                u = _gvUnit(data.kind === 'bounce' ? data.fromId : data.casterId); t = _gvUnit(data.targetId);
                                if (!(uv(u) || uv(t))) return null;
                                addAt(u); addAt(t); addAt(_gvUnit(data.casterId));
                            } else if (data.x != null && !tv(data.x, data.y)) return null;
                            break;
                        case 'sky-grab-fx':
                            t = _gvUnit(data.targetId);
                            if (!uv(t)) return null;
                            addAt(_gvUnit(data.casterId));
                            break;
                        case 'sky-throw-fx':
                        case 'vortex-fling-fx':
                            if (!(tv(data.fromX, data.fromY) || tv(data.toX, data.toY))) return null;
                            t = _gvUnit(data.targetId);
                            if (enemy(t)) pinEnds('fromX', 'fromY', null, 'toX', 'toY', null);
                            addAt(t, out.fromX, out.fromY, 0);
                            break;
                        case 'dash-cam-follow':
                            u = _gvUnit(data.casterId);
                            if (!(tv(data.fromX, data.fromY) && tv(data.toX, data.toY)) || concealed(u)) return null;
                            addAt(u);
                            break;
                        case 'floating-text':
                            /* the number still counts toward the action shot's TOTAL DMG on the guest; only the tile goes */
                            if (!tv(data.x, data.y)) { copy(); out.x = GV_HIDDEN_XY; out.y = GV_HIDDEN_XY; }
                            break;
                        case 'collision-fx':
                        case 'opp-banner':
                        case 'storm-lightning-fx':
                        case 'key-fx':
                        case 'eor-shot-focus':
                            if (!tv(data.x, data.y)) return null;
                            break;
                        case 'eor-focus':
                            /* a weather system's middle is a half square (state.js: the mean of its tiles, 4.5,4.5 for a whole
                               10×10 board), which is in no fog set: the guest never got the camera move for a weather callout
                               (two-seat check 2026-11-10). Judged on its nearest square, as the guest's own gate does. */
                            if (!tv(Math.round(data.x), Math.round(data.y))) return null;
                            break;
                        case 'det-cine':
                            if (data.ds && !tv(data.ds.x, data.ds.y)) return null;
                            break;
                        case 'vfx3d': {
                            var p = data.params || {}, pts = [];
                            if (p.tx !== undefined) pts.push([p.tx, p.ty]);
                            if (p.fromX !== undefined) pts.push([p.fromX, p.fromY]);
                            if (p.toX !== undefined) pts.push([p.toX, p.toY]);
                            if (p.casterX !== undefined) pts.push([p.casterX, p.casterY]);
                            if (p.hitTiles) for (i = 0; i < p.hitTiles.length; i++) pts.push([p.hitTiles[i].x, p.hitTiles[i].y]);
                            if (!pts.length) break;
                            var vShow = false;
                            for (i = 0; i < pts.length && !vShow; i++) vShow = tv(pts[i][0], pts[i][1]);
                            if (!vShow) return null;
                            break;
                        }
                        case 'vfx3d-x': {
                            var anc = (window._VFXX_ANCHORS || {})[data.fn], xa = data.args || [];
                            if (!anc) break;
                            var xShow = false;
                            for (i = 0; i < anc.length && !xShow; i++) {
                                var ax = xa[anc[i][0]], ay = xa[anc[i][1]];
                                xShow = typeof ax === 'number' && typeof ay === 'number' && tv(ax, ay);
                            }
                            if (!xShow) return null;
                            break;
                        }
                        case 'spell-focus-cam':
                        case 'support-cine':
                            u = _gvUnit(data.casterId);
                            if (masked(u)) {
                                if (tv(data.tx, data.ty)) addAt(u);
                                else { copy(); out.cx = GV_HIDDEN_XY; out.cy = GV_HIDDEN_XY; out.tx = GV_HIDDEN_XY; out.ty = GV_HIDDEN_XY; }   // a self-cast aims at its own tile
                            }
                            t = _gvUnit(data.tgtId);
                            if (masked(t)) { if (uv(u) && !masked(u)) addAt(t); else { copy(); out.tx = GV_HIDDEN_XY; out.ty = GV_HIDDEN_XY; } }
                            if (data.landId != null && (out.tx === GV_HIDDEN_XY || (masked(_gvUnit(data.landId)) && !tv(data.tx, data.ty)))) { copy(); out.landId = null; }   // a hidden landing names no mover
                            break;
                        case 'cam-action-settle':
                            u = _gvUnit(data.unitId);
                            if (masked(u) && data.x != null && !tv(data.x, data.y)) { copy(); out.x = null; out.y = null; }
                            break;
                        case 'camera-events': {
                            var evs = data.events || [], nev = null;
                            for (i = 0; i < evs.length; i++) {
                                var e = evs[i];
                                if (!e || e.type !== 'offensive') continue;
                                var es = _gvUnit(e.srcId), et = _gvUnit(e.tgtId);
                                if (!masked(es) && !masked(et)) continue;
                                if (!nev) nev = evs.slice();
                                var ne = nev[i] = Object.assign({}, e);
                                if (masked(es)) { if (uv(et) && !masked(et)) addAt(es); else { ne.srcX = GV_HIDDEN_XY; ne.srcY = GV_HIDDEN_XY; } }
                                if (masked(et)) { if (uv(es) && !masked(es)) addAt(et); else { ne.tgtX = GV_HIDDEN_XY; ne.tgtY = GV_HIDDEN_XY; } }
                            }
                            if (nev) { copy(); out.events = nev; }
                            break;
                        }
                        default: {
                            /* id-only beats (cinematics, banners, death / fall cams): a masked unit's tile rides along only
                               when the beat also involves a unit the guest can see — the cinematic is on screen then */
                            var ids = [data.unitId, data.casterId, data.targetId, data.initiatorId, data.partnerId, data.blitzUnitId]
                                .concat(Array.isArray(data.targetIds) ? data.targetIds : [], Array.isArray(data.allyIds) ? data.allyIds : []);
                            var refs = [], anyMasked = false, anyShown = false;
                            for (i = 0; i < ids.length; i++) {
                                if (ids[i] == null) continue;
                                var r = _gvUnit(ids[i]);
                                if (!r) continue;
                                refs.push(r);
                                if (masked(r)) anyMasked = true;
                                else if (r.player === gp || uv(r)) anyShown = true;
                            }
                            if (anyMasked && anyShown) refs.forEach(function(r) { addAt(r); });
                        }
                    }
                } catch (err) {
                    console.warn('[NETMASK] relay filter failed (' + data.type + ') — sent as is', err);
                    return data;
                }
                if (at.length) copy()._at = at;
                return out;
            };

            function _leanTrim(s) {
                var st = window._gameState;
                var gen = [NET.matchId, st && st.phase, st && st.matchNumber, st && st.round, st && st.winner].join('|');
                var now = Date.now(), L = NET._leanSent;
                if (!L || L.gen !== gen || now - L.at > LEAN_FULL_MS || window._ewDecided(st)) L = NET._leanSent = { gen: gen, at: now, j: {} };
                for (var k in s) {
                    if (!s.hasOwnProperty(k)) continue;
                    var v = s[k];
                    if (!v || typeof v !== 'object') continue;
                    var j;
                    try { j = JSON.stringify(v); } catch (e) { delete L.j[k]; continue; }   // a cycle: the guarded stringify handles the whole
                    if (j.length < LEAN_MIN) continue;
                    if (L.j[k] === j) delete s[k];
                    else L.j[k] = j;
                }
            }

            /* battle.js _stageVictoryPodium calls this before it lines up the cast: the final snapshot (the winner and
               the real board) is sent at once, past the 50 ms throttle, because nothing is sent while the podium is up */
            window._ewFlushFinalSync = function() {
                if (!NET.online || NET.role !== 'host' || !window._ewDecided(state)) return;
                if (NET.syncThrottle) { clearTimeout(NET.syncThrottle); NET.syncThrottle = null; }
                NET._syncPending = false;
                window._broadcastState();
            };

            window._broadcastState = function() {
                /* REPLAY TAP: the recorder rides the exact same sync points the
                   online guest does — every _broadcastState call is a potential
                   snapshot (it has its own throttle + per-key dedup inside). */
                if (typeof window._ewRecTick === 'function') {
                    try { window._ewRecTick(); } catch (e) {}
                }
                if (!NET.online || NET.role !== 'host' || !NET.socket || !NET.socket.connected) return;
                if (NET._recovering && !window._ewDecided(state)) return;
                if (window._ewDecided(state) && NET._recovering) { _hideReconnectOverlay(); if (window._ewReleaseRecoveryWork) window._ewReleaseRecoveryWork(false); }

                if (state.winner && state.isRankedMatch && !NET._rankedResultEmitted) {
                    NET._rankedResultEmitted = true;
                    var durationMs = state.startTime ? Date.now() - state.startTime : 0;
                    NET.socket.emit('ranked-result', {
                        winnerId: state.winner,
                        loserId: state.winner === 1 ? 2 : 1,
                        durationMs: durationMs,
                        teamSize: CONFIG.teamSize || 4,
                        mapModeId: NET.matchMapModeId || activeGameMode || null
                    });
                    console.log('[NET] Emitted ranked-result: winner=' + state.winner);
                }
                /* the result podium is viewer-local (battle.js _stageVictoryPodium revives + lines up OUR cast): the guest
                   already has the final board, so nothing staged for it is sent */
                if (window._ewDecided(state) && typeof window._ewPodiumStaged === 'function' && window._ewPodiumStaged()) return;

                // Throttle to ~50ms, but with a TRAILING-edge flush: if more
                // state changes arrive during the window, remember to send the
                // latest state when the window closes (otherwise the final
                // post-action state is silently dropped and the guest goes stale).
                if (NET.syncThrottle) { NET._syncPending = true; return; }
                NET.syncThrottle = setTimeout(function() {
                    NET.syncThrottle = null;
                    if (NET._syncPending) { NET._syncPending = false; window._broadcastState(); }
                }, 50);
                try {
                    var s = _serializeState();
                    if (!s) return;
                    /* THE GUEST'S VIEW: fogged enemies masked BEFORE the lean dedup (it compares what is really sent) */
                    var _gvUnits = _guestViewFilter(s);
                    _leanTrim(s);
                    /* HIDDEN TRAPS STAY ON THE HOST (2026-10-21, PvP audit #3): the host's own unrevealed traps
                       were sent to the guest, where only the renderer hid them (devtools showed them, and the
                       guest's move preview stopped on them). The host alone springs traps, so the guest only
                       gets its own traps plus the ones a Dowsing Rod revealed to it. A fresh array: s.traps
                       is the host's live list by reference. */
                    _guestTrapFilter(s);
                    var json = _ewSafeStringify(s);
                    if (json === NET.lastSyncJson) return;
                    NET.lastSyncJson = json;
                    /* a cycle was cut — emit the CLEAN copy, socket.io
                       serializes the object it is handed, not our string */
                    if (_ewSafeStringify.dropped) s = JSON.parse(json);
                    /* Checksum stamp — added AFTER the dedup compare (the seq
                       increments every send, so including it in `json` would
                       make every snapshot look "changed" and kill the dedup). */
                    NET._csumSeq = (NET._csumSeq || 0) + 1;
                    s._csumSeq = NET._csumSeq;
                    s._csum = _ewStateChecksum(window._gameState, _gvUnits);
                    _packClock(s);
                    s._matchId = NET.matchId;
                    NET.socket.emit('state-sync', s);
                    _hostSaveWrite(false);   // THE HOST'S RELOAD, RESTORED: the host's own save follows the board
                } catch (e) {
                    console.error('[NET] Serialize error:', e);
                }
            };

            // ── Host turn-handoff heartbeat ─────────────────────────────────
            // During the REMOTE player's turn the host is idle (it has broadcast
            // the handoff once and is now waiting for the guest's input), so it
            // emits no further state-syncs. That makes the single turn-handoff
            // packet a single point of failure: if the guest doesn't apply it
            // (a battle-start / socket-ready race), it never learns the turn
            // changed and the match DEADLOCKS with no recovery path.
            //
            // Fix: while it's the remote player's turn, periodically re-send the
            // authoritative state (bypassing the lastSyncJson dedup) so a missed
            // handoff self-heals within ~1.2s. Re-applying identical state on the
            // guest is idempotent — _applyRemoteState preserves the guest's
            // in-progress UI (_guestUIKeys), so it won't disturb an active player.
            if (!window._NET._handoffHeartbeat) {
                window._NET._handoffHeartbeat = setInterval(function() {
                    try {
                        var N = window._NET, st = window._gameState;
                        if (!N || !N.online || N.role !== 'host' || !N.socket) return;
                        if (!st || st.phase !== 'battle') return;
                        /* THE LAST WORD (online playtests 2026-10-23: the host showed DEFEAT, the guest sat on the board for
                           3½ minutes; a sudden-death kill never reached the guest, whose result read 4 v 4): the match ends
                           inside finalizeMatch, which never broadcasts, and this heartbeat used to stop the moment a
                           winner was set — so nothing carried the winner, or the last death that lands after it, to the
                           guest. For a while after the end it keeps syncing (the JSON dedup drops repeats). */
                        if (st.winner || st._winCondition === 'draw') {
                            var _nowE = Date.now();
                            if (!N._endSyncUntil) N._endSyncUntil = _nowE + 20000;
                            if (_nowE <= N._endSyncUntil && window._broadcastState) window._broadcastState();
                            return;
                        }
                        N._endSyncUntil = 0;
                        var remoteP = N.myPlayer === 1 ? 2 : 1;
                        // During the remote player's turn, FORCE a resend
                        // (bypassing the dedup) so a missed turn-handoff packet
                        // self-heals. During the host's own turn just call
                        // _broadcastState — the JSON dedup already suppresses
                        // no-change sends, and this picks up delayed damage /
                        // DoT / counter hits that land on impact timers between
                        // clicks (the guest's "HP never updates" staleness).
                        if (st.activePlayer === remoteP) N.lastSyncJson = '';
                        if (window._broadcastState) window._broadcastState();
                    } catch (e) { /* never let the heartbeat throw */ }
                }, 1200);
            }

            var _guestUIKeys = [
                'selectedUnitId', 'focusedUnitId', 'hoverUnitId',
                'actionMode', 'actionMenuView', 'selectedTool',
                'pendingTarget', 'comboPartner',
                // the INSPECT card toggle is per-viewer UI — without this the
                // host's ⓘ state would stomp the guest's on every state-sync
                'showUnitInfo',
                // quick-menu anchors (enemy/ally card, tile card) — guest-local
                // too, or the handoff heartbeat closes the guest's open card
                '_enemyActionTargetId', '_tileActionTarget',
                // sky-throw destination hover preview — per-viewer hover UI
                '_skyThrowDestKey',
                // two-click casts (wave B): the first pick is per-viewer aiming UI
                '_spellPick1',
                // Tune Frequency's picked frequency (C1): per-viewer menu pick
                '_tunePick', '_bpPick',
                // quick-menu AoE placement: no target list (per-viewer aiming UI)
                '_quickAoePlace', '_quickAoeStage', '_quickAoeFrom',
                // the Tab spell-target cycle (per-viewer aiming UI; its rows hold unit objects)
                '_spellCycleTargets', '_spellCycleIndex',
                // per-viewer one-shot achievement guard (see skip list)
                '_matchAchievements',
                '_matchAchievementsKey',
                // per-viewer audio mix — snapshots from older builds (and
                // replays) still carry these; never let them stomp the sliders
                'musicVolume', 'sfxVolume', 'ambienceVolume',
                // the saved display settings (see the skip list): each viewer keeps their own
                'cinematicActionCam', 'cinematicMode', 'animationsDisabled', 'nametagMode', 'particleSettings',
                // each seat's own camera + pointer (see the skip list)
                '_userPanning', '_userOrbiting', 'userZoomScale', '_fullMapOverview', '_deferredTurnPanUnitId',
                'cameraMode', 'dioramaCamZ', 'cameraDisabled', '_effectiveCamZ', '_camFocalPxX',
                '_camFocalPxY', '_moveHoverActive', '_moveHoverKey', '_hoverZ', '_suppressHoverPreviewUntil',
                'selectedPanelFlash', 'paintPreview', 'builderSelectedPlayer', 'builderSelectedSlot', 'copiedUnitBuild'
            ];

            var _grsRaf = 0, _grsTo = 0;
            function _guestRenderSoon() {
                if (_grsRaf || _grsTo) return;
                var run = function () {
                    if (_grsRaf) cancelAnimationFrame(_grsRaf);
                    if (_grsTo) clearTimeout(_grsTo);
                    _grsRaf = 0; _grsTo = 0;
                    if (typeof window.render === 'function') window.render();
                };
                _grsRaf = requestAnimationFrame(run);
                _grsTo = setTimeout(run, 120);   // a hidden tab has no frames
            }

            function _applyRemoteState(data) {
                var st = window._gameState;
                if (!st || !data || typeof data !== 'object') return false;
                data = _unpackClock(data);
                try {
                    _restoreOnlineContext(data);

                    var savedUI = {};
                    _guestUIKeys.forEach(function(k) {
                        savedUI[k] = st[k];
                    });

                    var savedGuestAuto = st.autoPlayers ? st.autoPlayers[2] : false;

                    var prevPhase = st.phase;

                    /* THE GUEST'S OWN REFUSAL LINES (11-11, battle.js addLog o.mine): lines this guest wrote for its own
                       refused click live only here; the snapshot below replaces the whole log. Keep them and put each
                       back under the host lines it stood under (lgN). A shorter host log = a new match: they go. */
                    var _lgKeep = Array.isArray(st.logEntries) ? st.logEntries.filter(function(e) { return e && typeof e === 'object' && e.lg; }).slice(-30) : [];

                    _deserializeInto(st, data);
                    if (_lgKeep.length && Array.isArray(st.logEntries)) {
                        st.logEntries = st.logEntries.filter(function(e) { return !(e && typeof e === 'object' && e.lg); });   // a snapshot that left the log alone
                        var _lgHostN = st.logEntries.length;
                        _lgKeep = _lgKeep.filter(function(e) { return (e.lgN | 0) <= _lgHostN; });
                        for (var _lgI = 0; _lgI < _lgKeep.length; _lgI++) {
                            st.logEntries.splice(Math.min((_lgKeep[_lgI].lgN | 0) + _lgI, st.logEntries.length), 0, _lgKeep[_lgI]);
                        }
                    }
                    // A host snapshot may replace the entire shotClock object.
                    // Reapply viewer-local suspension before UI/clock consumers.
                    if (typeof window._applyShotClockPause === 'function') window._applyShotClockPause();
                    if (st.phase === 'battle' && typeof window._ensureMatchClockInterval === 'function') window._ensureMatchClockInterval();

                    /* The authoritative result is here — retire the guest's
                       latency-hiding move hologram (tag set on emit). */
                    if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.clearGhostUnit) {
                        try { ThreeRenderer.clearGhostUnit('netPending'); } catch (e) {}
                    }

                    // ── Keep CONFIG board dimensions in lock-step with the synced board ──
                    // bw()/bh()/isInside() derive bounds from CONFIG.boardWidth/Height, but
                    // CONFIG is a LOCAL global that is never synced. If the guest's CONFIG
                    // board size is smaller than the host's actual board (e.g. the host's map
                    // generated/resized larger than the mode the guest applied), every tile
                    // past that bound is treated as out-of-bounds on the guest: getMoveTiles
                    // returns 0 (units appear "stuck") and the renderer skips those tiles
                    // ("can't see the terrain"). This bites the FAR edge first — exactly where
                    // P2 spawns — so P2's whole spawn region vanishes on the guest while P1's
                    // near edge looks fine. Re-derive the guest's CONFIG dims from the actual
                    // synced board so bounds always match what the host sent.
                    if (typeof CONFIG !== 'undefined' && st.boardTerrain && st.boardTerrain.length) {
                        var _bh = st.boardTerrain.length;
                        var _bw = (st.boardTerrain[0] && st.boardTerrain[0].length) || CONFIG.boardWidth;
                        if (_bw && (CONFIG.boardWidth !== _bw || CONFIG.boardHeight !== _bh)) {
                            CONFIG.boardWidth = _bw;
                            CONFIG.boardHeight = _bh;
                            CONFIG.boardSize = Math.max(_bw, _bh);
                            if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                            st._terrainVersion = (st._terrainVersion || 0) + 1; // force a terrain re-render
                        }
                    }

                    _guestUIKeys.forEach(function(k) {
                        st[k] = savedUI[k];
                    });

                    /* comboPartner is a LIVE UNIT REFERENCE preserved across
                       syncs, but st.units was just replaced wholesale — left
                       alone it points at a detached pre-sync object whose
                       .ap/.hp never update (the combo verb then rejects on
                       phantom-stale AP). Re-resolve it into the fresh array. */
                    if (st.comboPartner && st.comboPartner.id) {
                        st.comboPartner = st.units.find(function(u) {
                            return u.id === st.comboPartner.id && !u.dead;
                        }) || null;
                    }

                    /* a new match opens on the automatic zoom here too (the host does it in its battle start) */
                    if (prevPhase !== 'battle' && st.phase === 'battle') { st.userZoomScale = 0; st._userPanning = false; st._userOrbiting = false; }

                    if (st.autoPlayers) st.autoPlayers[2] = savedGuestAuto;

                    /* THE WHOLE PLANET IS THE BOARD: the host laid the frame round another face; the guest's own field record,
                       picture and camera follow in the same step (battle.js planetFieldApply, idempotent) */
                    try { if (st._planet && typeof window.planetFieldApply === 'function') window.planetFieldApply(); } catch (e) {}

                    /* THE ACTION UNDER WAY: the menu stays shut while the host still has this unit's order to pay */
                    st._actionExecuting = !!(NET.myPlayer === 2 && st._remoteBusyId != null && st._remoteBusyId === st._blitzActiveUnitId && !st.winner);
                    st._walkAnimActive = false;

                    var _prevActivePlayer = st._guestPrevActivePlayer || 0;
                    var _prevActiveUnitId = st._guestPrevActiveUnitId || null;
                    if (st.phase === 'battle' && !st.winner && NET.myPlayer === 2) {
                        var myTurn = st.activePlayer === 2;

                        var _activeUnitChanged = st._blitzActiveUnitId !== _prevActiveUnitId;

                        if (!st._blitzActiveUnitId && _prevActiveUnitId) {
                            st.selectedUnitId = null;
                            st.focusedUnitId = null;
                            st.actionMode = null;
                            st.actionMenuView = 'root';
                            st.selectedTool = null;
                            st.pendingTarget = null;
                            st.comboPartner = null;
                        }

                        if (!myTurn) {

                            st.actionMode = null;
                            st.actionMenuView = 'root';
                            st.selectedTool = null;
                            st.pendingTarget = null;
                            st.comboPartner = null;

                            /* Select + follow the opponent's newly-active unit
                               ONLY when the viewer can genuinely see it.
                               _shouldCameraFollowUnit is screen-true (LOS fog
                               set + concealment) — snapping the camera (or the
                               selection ring) to a fog-hidden enemy hands its
                               position to the guest for free. Hidden enemy
                               turns leave the camera where the player put it;
                               the relayed walk/attack cams (already fog-
                               trimmed) cover anything that becomes visible. */
                            if (_activeUnitChanged && st._blitzActiveUnitId) {
                                var hostUnit = st.units.find(function(u) { return u.id === st._blitzActiveUnitId && !u.dead; });
                                if (hostUnit && typeof _shouldCameraFollowUnit === 'function' && _shouldCameraFollowUnit(hostUnit)) {
                                    st.selectedUnitId = hostUnit.id;
                                    if (typeof window._ewTurnKeep === 'function' && window._ewTurnKeep(hostUnit)) { /* THE VIEW OWNER (battle.js): this seat's own view already shows the unit */ }
                                    else if (typeof focusBoardCameraOnTiles === 'function') {
                                        var _bz = typeof getUserZoomScale === 'function' ? getUserZoomScale() : 1;
                                        var _dz = typeof getDefaultZoom === 'function' ? getDefaultZoom() : 1;
                                        /* THE TURN FRAME (2026-11-07): a hand zoom closer than the cap is pulled back to it (battle.js capTurnFrameZoom) */
                                        var _z1 = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? _bz : _dz;
                                        if (typeof capTurnFrameZoom === 'function') _z1 = capTurnFrameZoom(hostUnit, _z1);
                                        var _cl1 = typeof turnFrameTooClose === 'function' && turnFrameTooClose(hostUnit);
                                        /* and the resting angle, like the host's own CPU activations (a low hand angle never carries into the turn) */
                                        var _rt1 = (typeof camera !== 'undefined' && camera && !st._userPanning && !st._userOrbiting && Number.isFinite(camera._restTilt))
                                            ? Math.min(camera._restTilt, (typeof REST_TILT_MAX === 'number') ? REST_TILT_MAX : 62) : undefined;
                                        /* THE TURN OPENS ON ITS UNIT (battle.js _turnGlide): a unit off this seat's screen gets the quicker glide */
                                        var _tg1 = typeof window._ewTurnGlide === 'function' ? window._ewTurnGlide(hostUnit, 750) : { ms: 750, easing: 'easeInOut' };
                                        focusBoardCameraOnTiles([{ x: hostUnit.x, y: hostUnit.y }], {
                                            zoom: _z1, _applyZoom: _cl1, _bypassCap: _cl1, tilt: _rt1,
                                            holdMs: 99999, persist: true, transitionMs: _tg1.ms, easing: _tg1.easing, _fogAllowed: true
                                        });
                                    }
                                }
                            }
                        } else {

                            var targetUnit = null;
                            if (st._blitzActiveUnitId) {
                                targetUnit = st.units.find(function(u) {
                                    return u.id === st._blitzActiveUnitId && !u.dead && u.player === 2 && (u.ap || 0) > 0;
                                });
                            }
                            if (!targetUnit) {
                                for (var i = 0; i < st.units.length; i++) {
                                    var u = st.units[i];
                                    if (!u.dead && u.player === 2 && (u.ap || 0) > 0) {
                                        targetUnit = u;
                                        break;
                                    }
                                }
                            }
                            var _needsAutoSelect = !st.selectedUnitId || _prevActivePlayer !== 2;

                            if (targetUnit && st.selectedUnitId !== targetUnit.id) _needsAutoSelect = true;
                            if (st.selectedUnitId && !_needsAutoSelect) {
                                var selUnit = st.units.find(function(u) {
                                    return u.id === st.selectedUnitId && !u.dead;
                                });
                                if (!selUnit || (selUnit.ap || 0) <= 0) _needsAutoSelect = true;
                            }
                            if (_needsAutoSelect) {
                                if (targetUnit) {

                                    st._remoteAction = true;
                                    if (typeof selectUnit === 'function') selectUnit(targetUnit.id, { _auto: true });
                                    st._remoteAction = false;
                                    if (typeof window.playUnitSwitchChime === 'function') window.playUnitSwitchChime();
                                } else {
                                    st.selectedUnitId = null;
                                    st.focusedUnitId = null;
                                }
                            }
                        }
                    }
                    /* PvP playtest 2026-11-09 F2: an aim the guest had armed when its turn went (the shot clock, the host's
                       backstop, a one-click cast that ended the turn, the next unit auto-selected) left its forecast badges
                       ("−570") and footprint on the board for rounds — the aim was dropped above, its previews never were.
                       They come off with the aim. */
                    if ((savedUI.actionMode || savedUI.selectedTool) && !st.actionMode && !st.selectedTool
                        && typeof window.clearSpellAimPreviews === 'function') {
                        try { window.clearSpellAimPreviews(); } catch (e) {}
                    }
                    st._guestPrevActivePlayer = st.activePlayer;
                    st._guestPrevActiveUnitId = st._blitzActiveUnitId;
                    /* THE GUEST HELD PICK: the grab / unit pick the guest asked for has arrived → its spell is armed for the second click */
                    if (window._ewGuestHeldPick && typeof window._guestArmHeldPick === 'function') {
                        try { window._guestArmHeldPick(); } catch (e) {}
                    }

                    var appEl = document.querySelector('.app');
                    if (appEl) {
                        appEl.classList.toggle('setup-mode', st.phase === 'setup');
                        appEl.classList.toggle('battle-mode', st.phase === 'battle');
                    }

                    if (st.phase === 'battle' && (prevPhase !== 'battle' || !st._guestBoardBuilt)) {
                        st._guestBoardBuilt = true;

                        CONFIG.tileSize = BASE_TILE;
                        if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                    }

                    if (st.phase === 'battle' && typeof window._rebuildBlitzTurnOrderFromIds === 'function') {
                        window._rebuildBlitzTurnOrderFromIds();
                    }

                    /* THE LEAN SYNC (2026-10-07): mid-fight a snapshot repaints the HUD once per frame at most (a burst of packets
                       used to rebuild every panel per packet); a phase change, a result or a recovery still paints at once */
                    if (prevPhase === 'battle' && st.phase === 'battle' && !st.winner && !NET._recovering) _guestRenderSoon();
                    else if (typeof window.render === 'function') window.render();

                    if ((prevPhase === 'setup' || (NET._recovering && prevPhase !== 'battle')) && st.phase === 'battle') {

                        /* fresh match on the guest ⇒ void stale intro-skip /
                           ready votes (the host's OWN match-ready for THIS match
                           can't be missed: it's relayed on the same ordered
                           socket after the phase-flip snapshot we just applied) */
                        window._ewIntroRemoteSkip = false;
                        window._ewRemoteMatchReady = false;
                        window._ewRemoteIntroDone = false;

                        var _splashFn = NET._recovering ? function(done) { done(); } : typeof showVSSplash === 'function' ? showVSSplash
                                      : typeof window.showVSSplash === 'function' ? window.showVSSplash
                                      : typeof window.showVsSplash === 'function' ? window.showVsSplash
                                      : null;
                        if (_splashFn) {
                            // Loading screen first (asset gate: GLBs + battle
                            // track + sprites — battle.js showBattleLoadingScreen),
                            // then the VS splash. Mirrors the host's startMatch
                            // intro so the guest doesn't watch units pop 2D→3D.
                            var _introFn = NET._recovering ? _splashFn : (typeof window.showBattleLoadingScreen === 'function')
                                ? function (cb) { window.showBattleLoadingScreen(function () { _splashFn(cb); }); }
                                : _splashFn;
                            _introFn(function _afterGuestVSSplash() {

                                /* Tell the HOST our intro finished — it holds
                                   the engine start (round 1, shot clock) on
                                   this (battle.js _syncedAfterVSSplash). */
                                if (NET.socket) {
                                    NET.socket.emit('relay', { matchId: NET.matchId, type: 'intro-done', from: NET.myPlayer || 0 });
                                }

                                CONFIG.tileSize = BASE_TILE;
                                if (typeof invalidateLayoutCache === 'function') invalidateLayoutCache();

                                if (typeof _clearZoomMemo === 'function') _clearZoomMemo();
                                if (typeof renderBoard === 'function') renderBoard();
                                /* A naturally-finished intro already landed the
                                   camera on the tactical framing — snapping again
                                   caused the abrupt zoom-out cut after FIGHT!. */
                                if (window._ewIntroCamLanded) window._ewIntroCamLanded = false;
                                else if (typeof resetBoardCamera === 'function') resetBoardCamera(true);

                                /* Open on the guest's OWN side: only frame the
                                   active blitz unit when it's ours — framing
                                   the host's opening unit revealed its spawn. */
                                var activeU = null;
                                if (st._blitzActiveUnitId) {
                                    activeU = (st.units || []).find(function(u) { return u.id === st._blitzActiveUnitId && !u.dead && u.player === NET.myPlayer; });
                                }
                                if (!activeU) {
                                    activeU = (st.units || []).find(function(u) { return !u.dead && u.player === NET.myPlayer; });
                                }
                                if (activeU && typeof focusBoardCameraOnTiles === 'function') {
                                    var _bz3 = typeof getUserZoomScale === 'function' ? getUserZoomScale() : 1;
                                    var _dz3 = typeof getDefaultZoom === 'function' ? getDefaultZoom() : 1;
                                    var _z3 = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? _bz3 : _dz3;
                                    if (typeof capTurnFrameZoom === 'function') _z3 = capTurnFrameZoom(activeU, _z3);   // THE TURN FRAME
                                    var _cl3 = typeof turnFrameTooClose === 'function' && turnFrameTooClose(activeU);
                                    focusBoardCameraOnTiles([{ x: activeU.x, y: activeU.y }], {
                                        zoom: _z3, _applyZoom: _cl3, _bypassCap: _cl3,
                                        holdMs: 99999, persist: true, transitionMs: 600
                                    });
                                }

                                if (st.activePlayer === NET.myPlayer && st._blitzActiveUnitId) {
                                    var myU = (st.units || []).find(function(u) {
                                        return u.id === st._blitzActiveUnitId && !u.dead && u.player === NET.myPlayer;
                                    });
                                    if (myU) {
                                        st._remoteAction = true;
                                        if (typeof selectUnit === 'function') selectUnit(myU.id, { _auto: true });
                                        st._remoteAction = false;
                                    }
                                }
                                if (typeof window.render === 'function') window.render();
                            });
                        }
                    }

                    /* a draw is winner 0 (falsy): its own marker ends the guest's match too.
                       THE GUEST'S RESULT, EVERY MATCH (timing/counters playtest 2026-11-07 H7: after a first online match
                       the guest stayed on the board when the next one ended — a sudden-death win, the host on VICTORY):
                       the latch was a bare `true` that only a rematch cleared, so a second match in the same page (Main
                       Menu, then a new room) skipped finalizeMatch for good. It holds THIS match's id now. */
                    var _grsKey = NET.matchId || true;
                    if ((st.winner || st._winCondition === 'draw') && st._guestResultShown !== _grsKey) {
                        st._guestResultShown = _grsKey;

                        if (typeof window.finalizeMatch === 'function') {
                            try {
                                window.finalizeMatch();
                            } catch (e) {
                            }
                        } else if (typeof window.showResultOverlay === 'function') {
                            window.showResultOverlay();
                        }
                    }

                    /* ── Checksum report (see _ewStateChecksum) ─────────────
                       Recompute AFTER the whole apply (nothing between here
                       and _deserializeInto touches a hashed field — the UI
                       restores, auto-select and camera work above are all
                       per-viewer keys). Throttled to ~1 report / 1.5s so it
                       stays a rounding error inside the relay rate budget;
                       the server matches reports to stamps by seq, so
                       skipped syncs are fine. Live guests only — the replay
                       player is offline (NET.online false) and never emits. */
                    if (NET.online && NET.role === 'guest' && NET.socket && data._csumSeq != null) {
                        var _csNow = Date.now();
                        if (!NET._lastCsumReportAt || _csNow - NET._lastCsumReportAt > 1500) {
                            NET._lastCsumReportAt = _csNow;
                            NET.socket.emit('relay', { matchId: NET.matchId,
                                type: 'state-checksum',
                                seq: data._csumSeq,
                                round: st.round,
                                csum: _ewStateChecksum(st)
                            });
                        }
                    }
                } catch (e) {
                    console.error('[NET] State apply error:', e);
                    return false;
                }
                return true;
            }

            window._sendPartyConfig = function() {
                if (!NET.socket || NET.role !== 'guest') return;
                var st = window._gameState;
                /* THE MASTERY LEVEL (mondo 2026-11-11): each of my units' cosmetic level rides its meta as `ulv`; the host
                   cleans it and stamps it on the unit (battle.js _mlStampUnit), so both seats see it in the fight */
                var _mlMeta = st.partyMeta ? st.partyMeta[2] : null;
                try {
                    if (Array.isArray(_mlMeta) && window.ProfileSystem && typeof window.ProfileSystem.unitMasteryLevel === 'function') {
                        _mlMeta = _mlMeta.map(function (m) { return (m && m.race) ? Object.assign({}, m, { ulv: window.ProfileSystem.unitMasteryLevel(m.race) || 1 }) : m; });
                    }
                } catch (e) { _mlMeta = st.partyMeta ? st.partyMeta[2] : null; }
                NET.socket.emit('party-config', { matchId: NET.matchId,
                    builds: st.partyBuilds[2],
                    loadouts: st.loadouts[2],
                    name: st.partyNames ? st.partyNames[2] : 'Player 2',
                    meta: _mlMeta
                });
            };

            /* THE HOST'S RELOAD, RESTORED: the host's own whole match (unfiltered: this is the host's own browser), kept
               for its own reload. Only a quiet board with a unit up is kept (no action, walk or death in flight), so a
               restored match always has somebody whose turn it is; a busy board keeps the last quiet save. */
            var _hostSaveAt = 0;
            function _hostSaveWrite(force) {
                try {
                    var st = window._gameState;
                    if (!NET.online || NET.role !== 'host' || !NET.matchId || !st || st.phase !== 'battle' || window._ewDecided(st)) return;
                    if (NET._recovering || NET._recoveryFailed || NET._hostRestoring || NET._bootRejoin) return;
                    if (st._actionExecuting || st._walkAnimActive || st.aiThinking) return;
                    var _simul = typeof window._isSimulMode === 'function' && window._isSimulMode();
                    if (!st._blitzActiveUnitId && !_simul) return;
                    if (typeof window._ewRecoverySnapshotReady === 'function' && !window._ewRecoverySnapshotReady()) return;
                    var now = Date.now();
                    if (!force && now - _hostSaveAt < 1500) return;
                    var s = _serializeState();
                    if (!s) return;
                    _packClock(s);
                    s._matchId = NET.matchId;
                    s._hostSaveAt = now;
                    sessionStorage.setItem('ew_hostSave', _ewSafeStringify(s));
                    _hostSaveAt = now;
                } catch (e) {}
            }
            window._ewHostSaveWrite = _hostSaveWrite;
            window.addEventListener('pagehide', function() { _hostSaveWrite(true); });

            setInterval(function() {
                _hostSaveWrite(false);
                /* THE SEAT HOLD (index.html): an online battle keeps a worker telling the server this page is alive, so a
                   page busy building a board or reloading keeps its seat past the socket's heartbeat; off at the result */
                try {
                    var _hs = window._gameState;
                    var _holdOn = NET.online && NET.rejoinToken && NET.roomCode && _hs && _hs.phase === 'battle' && !_ewPostMatch() && !NET._recoveryFailed;
                    if (_holdOn && typeof window._ewSeatHoldStart === 'function') window._ewSeatHoldStart(NET.roomCode, NET.rejoinToken);
                    else if (!_holdOn && !NET._wasInMatch && !NET._recovering && window._ewSeatHold && window._ewSeatHold.running && window._ewSeatHoldStop) window._ewSeatHoldStop();
                    /* THE ROOM ON A RELOAD: the fight's map is kept beside the rejoin keys, so a reloaded page surveys the
                       arena's room while its socket is still connecting */
                    if (_holdOn) { try { if (typeof activeGameMode !== 'undefined' && activeGameMode) sessionStorage.setItem('ew_rejoinMap', String(activeGameMode)); } catch (e) {} }
                    /* THE SQUAD ON A RELOAD: the squad rides along too, so a reloaded page's REMATCH fields the same squad by
                       itself (without it the page fell to the party builder while the other seat sat locked and waiting) */
                    if (_holdOn && NET._squad && !NET._squadKept) { try { sessionStorage.setItem('ew_rejoinSquad', JSON.stringify(NET._squad)); NET._squadKept = true; } catch (e) {} }
                } catch (e) {}
                if (!NET.online) {
                    /* no session, no room chip (PvP playtest 2026-11-09 F8: the chip stayed up over later offline matches) */
                    var _stale = document.getElementById('netStatusIndicator'); if (_stale) _stale.remove();
                    return;
                }
                /* a session whose room is gone hides the chip too (two-seat check 2026-11-10: a reloaded host kept NET.online
                   after its room closed) */
                var ind = document.getElementById('netStatusIndicator');
                if (!NET.online || !NET.roomCode) { if (ind && ind.style.display !== 'none') ind.style.display = 'none'; return; }
                if (ind && ind.style.display === 'none') ind.style.display = '';
                if (!ind) {
                    ind = document.createElement('div');
                    ind.id = 'netStatusIndicator';
                    ind.style.cssText = 'position:absolute;top:8px;right:12px;z-index:1400;font-size:0.75rem;padding:4px 10px;border-radius:6px;pointer-events:none;';
                    (document.getElementById("game-viewport") || document.body).appendChild(ind);
                }
                var ok = NET.socket && NET.socket.connected;
                ind.textContent = ok ?
                    '🟢 Online — Room ' + NET.roomCode + ' — You are P' + NET.myPlayer :
                    '🔴 Disconnected';
                ind.style.background = ok ? 'rgba(85,211,138,0.15)' : 'rgba(255,107,107,0.15)';
                ind.style.color = ok ? 'var(--green)' : 'var(--red)';
                /* under the map name, never on it (matchup playtests 2026-10-23, two of six: the chip sat across
                   "AREA 51 ARENA" in the top right) — the name block can be moved in the UI Maker, so it is measured */
                var top = 8, right = 12;
                try {
                    var meta = document.querySelector('.ew-matchmeta'), host = ind.parentElement;
                    var mr = meta && meta.getBoundingClientRect(), hr = host && host.getBoundingClientRect();
                    var ir = ind.getBoundingClientRect();
                    /* the result screen's DEBRIEF column owns the top right (PvP playtest 10-24: the chip sat across the
                       HONOURS / PERFORMANCE tabs) — the chip steps left of it, at the top, where the stage is empty */
                    var deb = document.querySelector('#resultOverlay .vic-debrief');
                    var dr = deb && deb.getBoundingClientRect();
                    if (dr && hr && dr.width > 0 && dr.height > 0 && dr.top - hr.top < 80 && dr.right > hr.right - ir.width - 24) {
                        right = Math.max(12, Math.round(hr.right - dr.left + 12));
                    } else if (mr && hr && mr.height > 0 && mr.top - hr.top < 80 && mr.right > ir.left && mr.left < ir.right) {
                        top = Math.round(mr.bottom - hr.top + 6);
                    }
                } catch (e) {}
                if (ind.style.top !== top + 'px') ind.style.top = top + 'px';
                if (ind.style.right !== right + 'px') ind.style.right = right + 'px';
            }, 2000);

            /* THE SEAT HOLD (PvP playtest 2026-11-09 B3): a page that unloads mid-match (F5, a crashed tab)
               tells the server at once that it is coming back, so the seat is held while the new page boots
               (server.js holdSeat; index.html's first script keeps it held). */
            window.addEventListener('pagehide', function() {
                try {
                    if (!NET.online || !NET.rejoinToken || !NET.roomCode || _ewPostMatch() || !navigator.sendBeacon) return;
                    navigator.sendBeacon('/api/seat-hold', JSON.stringify({ roomCode: NET.roomCode, rejoinToken: NET.rejoinToken }));
                } catch (e) {}
            });

            try {
                var savedToken = sessionStorage.getItem('ew_rejoinToken');
                var savedRoom = sessionStorage.getItem('ew_rejoinRoom');
                var savedRole = sessionStorage.getItem('ew_rejoinRole');
                if (savedToken && savedRoom) {
                    console.log('[NET] Found saved rejoin credentials, attempting rejoin to room ' + savedRoom);

                    sessionStorage.removeItem('ew_rejoinToken');
                    sessionStorage.removeItem('ew_rejoinRoom');
                    sessionStorage.removeItem('ew_rejoinRole');

                    NET.rejoinToken = savedToken;
                    NET.roomCode = savedRoom;
                    NET.role = savedRole;
                    NET._wasInMatch = true;
                    NET._bootRejoin = true;   // THE HOST'S RELOAD: this page booted into a rejoin (it holds no match of its own)
                    NET.online = true;
                    /* THE SEAT HOLD: index.html's first script already asked the server to keep this seat while
                       the page booted; count the deadline it answered with */
                    var _hold = window._ewSeatHold, _holdS = 90;
                    if (_hold && _hold.ok && _hold.remainingSeconds > 0 && _hold.at)
                        _holdS = Math.max(5, Math.round(_hold.remainingSeconds - (Date.now() - _hold.at) / 1000));
                    _showReconnectOverlay('Reconnecting', _holdS);
                    /* THE SQUAD ON A RELOAD: the squad this seat fielded, for the room's rematch */
                    try {
                        var savedSquad = JSON.parse(sessionStorage.getItem('ew_rejoinSquad') || 'null');
                        if (savedSquad && Array.isArray(savedSquad.slots) && savedSquad.slots.length) { NET._squad = savedSquad; NET._squadKept = true; }
                    } catch (e) {}
                    /* THE ROOM ON A RELOAD: survey the fight's arena room now (see _recoveryArenaWait) */
                    try {
                        var savedMap = sessionStorage.getItem('ew_rejoinMap');
                        if (savedMap && typeof window._hqArenaWarm === 'function') { var _rw = window._hqArenaWarm(savedMap, true); if (_rw && _rw.catch) _rw.catch(function() {}); }
                    } catch (e) {}
                    _connectSocket(function() {

                    });
                }
            } catch(e) {}

        })();

        /* ═══════════════════════════════════════════════════════════════════
           MATCH REPLAY — recorder + cinematic player
           ═══════════════════════════════════════════════════════════════════
           Every local (VS-CPU / hotseat) match and every ONLINE-HOST match is
           silently recorded as the same stream the online guest consumes:
             • delta state snapshots (via _ewSerializeState, per-key + per-unit
               dedup so a long match stays a few MB, gzip'd on save)
             • the full relay presentation stream (banners, action cameras,
               walk/jump/displace anims, strike leaps, VFX, SFX, cinematics)
           Playback replays that stream through window._ewApplyRelay — the
           EXACT code path a live online guest renders with — so whatever the
           guest mirror can show, the replay can show. The engine and AI stay
           completely dormant during playback; fog is lifted for a clean
           spectator/trailer view; HUD is hidden vic-podium-style with
           letterbox bars and auto-hiding controls for screen recording.
           Latest finished match is kept in memory AND persisted to IndexedDB
           ('ew-replays-v1'), so it survives a reload. Guests can't record
           (they don't run the engine — the relay stream originates hostside).
           ═══════════════════════════════════════════════════════════════════ */
        (function() {
            'use strict';

            var IDB_NAME = 'ew-replays-v1';
            var IDB_STORE = 'replays';
            var IDB_KEY = 'last';
            var SNAP_THROTTLE_MS = 120;   /* max snapshot cadence (relay events are not throttled) */
            var MAX_EVENTS = 240000;      /* runaway-match memory backstop */

            /* Session/lobby control traffic — never part of a replay. */
            var SKIP_RELAY = {
                'intro-skip': 1, 'match-ready': 1, 'intro-done': 1,
                'rematch-request': 1, 'rematch-accept': 1,
                'guest-locked': 1, 'host-locked': 1, 'arena-check': 1, 'arena-ready': 1, 'arena-busy': 1,
                'game-mode': 1, 'multiplayer-mode': 1,
                'pickup-dialog': 1, 'pickup-response': 1
            };
            /* Camera-driving relay types — skippable when the user takes the
               camera themselves (free-cam mode for filming trailers). */
            var CAMERA_RELAY = {
                'camera-events': 1, 'cam-action-settle': 1, 'dash-cam-follow': 1,
                'unit-fall-follow': 1, 'spell-focus-cam': 1, 'eor-shot-focus': 1, 'eor-focus': 1, 'eor-read': 1
            };

            /* ── IndexedDB (localStorage's ~5MB quota is too small for this) ── */
            function _idbOpen() {
                return new Promise(function(resolve, reject) {
                    try {
                        var req = indexedDB.open(IDB_NAME, 1);
                        req.onupgradeneeded = function() {
                            var db = req.result;
                            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
                        };
                        req.onsuccess = function() { resolve(req.result); };
                        req.onerror = function() { reject(req.error); };
                    } catch (e) { reject(e); }
                });
            }
            function _idbPut(val) {
                return _idbOpen().then(function(db) {
                    return new Promise(function(resolve, reject) {
                        var tx = db.transaction(IDB_STORE, 'readwrite');
                        tx.objectStore(IDB_STORE).put(val, IDB_KEY);
                        tx.oncomplete = function() { db.close(); resolve(); };
                        tx.onerror = function() { db.close(); reject(tx.error); };
                    });
                });
            }
            function _idbGetRaw() {
                return _idbOpen().then(function(db) {
                    return new Promise(function(resolve, reject) {
                        var tx = db.transaction(IDB_STORE, 'readonly');
                        var req = tx.objectStore(IDB_STORE).get(IDB_KEY);
                        req.onsuccess = function() { db.close(); resolve(req.result || null); };
                        req.onerror = function() { db.close(); reject(req.error); };
                    });
                });
            }

            function _gzipStr(str) {
                if (typeof CompressionStream === 'undefined') return Promise.resolve({ gz: false, data: str });
                try {
                    var stream = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
                    return new Response(stream).blob().then(function(b) { return { gz: true, data: b }; });
                } catch (e) { return Promise.resolve({ gz: false, data: str }); }
            }
            function _gunzipToStr(stored) {
                if (!stored.gz) {
                    return typeof stored.data === 'string'
                        ? Promise.resolve(stored.data)
                        : new Response(stored.data).text();
                }
                var stream = stored.data.stream().pipeThrough(new DecompressionStream('gzip'));
                return new Response(stream).text();
            }

            /* ══════════════════ RECORDER ══════════════════ */

            var REC = window._EW_REC = {
                active: false, t0: 0, events: [], meta: null,
                keyJson: null, unitJson: null, unitOrder: '', arrLen: null,
                lastSnapAt: 0, trailTimer: null, blocked: false
            };

            function _recStart(st) {
                REC.active = true;
                REC.t0 = performance.now();
                REC.events = [];
                REC.keyJson = {};
                REC.unitJson = {};
                REC.unitOrder = '';
                REC.arrLen = {};
                REC.lastSnapAt = 0;
                REC.blocked = false;
                REC.meta = {
                    v: 1,
                    startedAt: Date.now(),
                    mode: (typeof activeGameMode !== 'undefined') ? activeGameMode : null,
                    mpMode: (typeof activeMultiplayerMode !== 'undefined') ? activeMultiplayerMode : null,
                    teamSize: (typeof CONFIG !== 'undefined') ? (CONFIG.teamSize || null) : null,
                    names: st.partyNames ? { 1: st.partyNames[1], 2: st.partyNames[2] } : null,
                    online: !!(window._NET && window._NET.online)
                };
                _recCaptureSnap(true); /* full baseline — every key differs from the empty cache */
                console.log('[REPLAY] Recording started');
            }

            function _recAbort() {
                REC.active = false;
                REC.events = [];
                REC.keyJson = REC.unitJson = REC.arrLen = null;
                if (REC.trailTimer) { clearTimeout(REC.trailTimer); REC.trailTimer = null; }
            }

            /* Ride every _broadcastState call (renderBattleUpdate fires it on
               each engine update, online or not). Auto-starts at battle phase,
               finalizes on winner, aborts if the match is abandoned. */
            window._ewRecTick = function() {
                var st = window._gameState;
                if (!st) return;
                var RP = window._EW_REPLAY;
                if (RP && RP.playing) return;                     /* never record a replay of a replay */
                var N = window._NET;
                if (N && N.online && N.role === 'guest') return;  /* guest has no engine to record */
                if (!REC.active) {
                    if (REC.blocked) { if (st.phase !== 'battle') REC.blocked = false; return; }
                    if (st.phase === 'battle' && !st.winner && !st.devAutoSim) _recStart(st);
                    return;
                }
                if (st.phase !== 'battle' || st.devAutoSim) { _recAbort(); return; }
                var finalize = !!st.winner && !REC.meta.winner;
                _recCaptureSnap(finalize);
                if (finalize) _recFinalize(st);
            };

            window._ewRecRelay = function(data) {
                if (!REC.active || !data || SKIP_RELAY[data.type]) return;
                try {
                    REC.events.push({
                        t: Math.max(0, Math.round(performance.now() - REC.t0)),
                        k: 'r',
                        d: JSON.parse(JSON.stringify(data))
                    });
                } catch (e) {}
                if (REC.events.length > MAX_EVENTS) {
                    console.warn('[REPLAY] Event cap hit — recording aborted');
                    _recAbort();
                    REC.blocked = true;
                }
            };

            /* Delta snapshot: per-top-level-key JSON dedup, per-unit dedup for
               state.units (the hot key — only changed units are stored), and an
               append-only fast path for grow-only arrays like the battle log. */
            function _recCaptureSnap(force) {
                var now = performance.now();
                if (!force && now - REC.lastSnapAt < SNAP_THROTTLE_MS) {
                    /* trailing capture so the last state of a burst isn't dropped */
                    if (!REC.trailTimer) {
                        REC.trailTimer = setTimeout(function() {
                            REC.trailTimer = null;
                            if (REC.active) _recCaptureSnap(true);
                        }, SNAP_THROTTLE_MS + 20);
                    }
                    return;
                }
                REC.lastSnapAt = now;
                var s = (typeof window._ewSerializeState === 'function') ? window._ewSerializeState() : null;
                if (!s) return;
                var delta = {}, changed = false, key, j;

                if (Array.isArray(s.units)) {
                    var ids = [], ch = {}, anyU = false, i, u;
                    for (i = 0; i < s.units.length; i++) {
                        u = s.units[i];
                        ids.push(u.id);
                        try { j = JSON.stringify(u); } catch (e) { continue; }
                        if (REC.unitJson[u.id] !== j) {
                            REC.unitJson[u.id] = j;
                            ch[u.id] = JSON.parse(j);
                            anyU = true;
                        }
                    }
                    var orderStr = ids.join(',');
                    if (orderStr !== REC.unitOrder) { REC.unitOrder = orderStr; anyU = true; }
                    if (anyU) { delta.units = { _t: 'U', o: ids, c: ch }; changed = true; }
                }

                for (key in s) {
                    if (!s.hasOwnProperty(key) || key === 'units') continue;
                    try { j = JSON.stringify(s[key]); } catch (e) { continue; }
                    if (j === undefined || REC.keyJson[key] === j) continue;
                    var prev = REC.keyJson[key];
                    REC.keyJson[key] = j;
                    changed = true;
                    if (prev && prev.charAt(0) === '[' && j.charAt(0) === '[' && prev.length > 2 &&
                        j.length > prev.length &&
                        j.slice(0, prev.length - 1) === prev.slice(0, -1) &&
                        j.charAt(prev.length - 1) === ',' &&
                        REC.arrLen[key] != null) {
                        var full = JSON.parse(j);
                        delta[key] = { _t: 'A', a: full.slice(REC.arrLen[key]) };
                        REC.arrLen[key] = full.length;
                    } else {
                        delta[key] = JSON.parse(j);
                        REC.arrLen[key] = Array.isArray(delta[key]) ? delta[key].length : null;
                    }
                }

                if (!changed) return;
                REC.events.push({
                    t: Math.max(0, Math.round(now - REC.t0)),
                    k: 's',
                    d: delta
                });
                if (REC.events.length > MAX_EVENTS) {
                    console.warn('[REPLAY] Event cap hit — recording aborted');
                    _recAbort();
                    REC.blocked = true;
                }
            }

            function _recFinalize(st) {
                if (REC.trailTimer) { clearTimeout(REC.trailTimer); REC.trailTimer = null; }
                REC.meta.winner = st.winner;
                REC.meta.rounds = st.round || null;
                /* a match ended by the round limit has stepped one past it: the replay says Round 20, not 21 */
                { const _rl = st.matchClock && st.matchClock.roundLimit ? st.matchClock.roundLimit : 0;
                  if (_rl > 0 && !st.suddenDeathActive && REC.meta.rounds > _rl) REC.meta.rounds = _rl; }
                REC.meta.durationMs = Math.round(performance.now() - REC.t0);
                REC.meta.endedAt = Date.now();
                REC.meta.eventCount = REC.events.length;
                var recording = { v: 1, meta: REC.meta, events: REC.events };
                REC.active = false;
                REC.blocked = true; /* until phase leaves battle */
                window._EW_LAST_REPLAY = recording;
                REC.events = [];    /* recording object holds the only reference now */
                REC.keyJson = REC.unitJson = REC.arrLen = null;
                console.log('[REPLAY] Recording finished: ' + recording.meta.eventCount + ' events, ' +
                    Math.round(recording.meta.durationMs / 1000) + 's');
                try {
                    var json = JSON.stringify(recording);
                    _gzipStr(json).then(function(packed) {
                        return _idbPut({ meta: recording.meta, gz: packed.gz, data: packed.data });
                    }).then(function() {
                        console.log('[REPLAY] Saved to IndexedDB');
                    }).catch(function(e) {
                        console.warn('[REPLAY] Save failed (replay still available this session):', e);
                    });
                } catch (e) {
                    console.warn('[REPLAY] Serialize failed:', e);
                }
                /* Playback is offline-only — don't tease the button mid-session
                   online; the replay is saved and watchable from the main menu
                   after the session ends. */
                if (!(window._NET && window._NET.online)) _injectVictoryReplayBtn();
            }

            function _loadSavedReplay() {
                if (window._EW_LAST_REPLAY) return Promise.resolve(window._EW_LAST_REPLAY);
                return _idbGetRaw().then(function(stored) {
                    if (!stored || !stored.data) return null;
                    return _gunzipToStr(stored).then(function(json) {
                        var rec = JSON.parse(json);
                        window._EW_LAST_REPLAY = rec;
                        return rec;
                    });
                });
            }

            /* ══════════════════ PLAYER ══════════════════ */

            var R = window._EW_REPLAY = {
                playing: false, paused: false, speed: 1,
                idx: 0, playhead: 0, events: null, meta: null, timer: null, lastTick: 0,
                acc: null, accUnits: null, accOrder: null,
                autoCam: true, fogOff: true, letterbox: true,
                _prevActiveUnit: null, _boardBuilt: false, _endShown: false,
                _saved: null, _idleTimer: null, _durationMs: 0
            };

            var SPEEDS = [0.5, 1, 2, 4];

            /* Dead-air compression. A recording carries every second of human
               thinking time between actions, so a straight playback drags —
               long silent stretches where nothing on screen moves. While the
               engine is doing ANYTHING, snapshots land every ~120ms
               (SNAP_THROTTLE_MS) and relays are unthrottled, so any
               event-to-event gap bigger than GAP_CAP_MS is guaranteed idle
               time, not an in-flight animation. Rewriting the timeline caps
               each gap at GAP_CAP_MS: action keeps its exact recorded rhythm,
               idle stretches collapse to a short beat, and the whole match
               plays like continuous battle. Event objects are copied so the
               saved recording (IndexedDB / _EW_LAST_REPLAY) keeps its true
               timings. */
            var GAP_CAP_MS = 1500;
            function _compressTimeline(events) {
                var out = [], shift = 0, prevT = 0, i, ev, t;
                for (i = 0; i < events.length; i++) {
                    ev = events[i];
                    t = ev.t - shift;
                    if (t - prevT > GAP_CAP_MS) {
                        shift += (t - prevT) - GAP_CAP_MS;
                        t = prevT + GAP_CAP_MS;
                    }
                    out.push({ t: t, k: ev.k, d: ev.d });
                    prevT = t;
                }
                return out;
            }

            window._ewReplayLastMatch = function() {
                if (R.playing) return;
                if (window._NET && window._NET.online) {
                    _toast('Replay is not available during an online session.');
                    return;
                }
                var st = window._gameState;
                if (st && st.phase === 'battle' && !st.winner) {
                    _toast('Finish the current match first.');
                    return;
                }
                _loadSavedReplay().then(function(rec) {
                    if (!rec || !rec.events || !rec.events.length) {
                        _toast('No recorded match yet — play a match first!');
                        return;
                    }
                    _startPlayback(rec);
                }).catch(function(e) {
                    console.warn('[REPLAY] Load failed:', e);
                    _toast('No recorded match found.');
                });
            };

            function _startPlayback(rec) {
                var st = window._gameState;
                var N = window._NET;
                if (!st || !N) return;

                R.playing = true;
                R.paused = false;
                R.speed = 1;
                R.idx = 0;
                R.playhead = 0;
                R.events = _compressTimeline(rec.events);
                R.meta = rec.meta || {};
                R.acc = {};
                R.accUnits = {};
                R.accOrder = [];
                R._prevActiveUnit = null;
                R._boardBuilt = false;
                R._endShown = false;
                R._durationMs = R.events.length ? R.events[R.events.length - 1].t : 0;

                /* Pin the environment: viewer = P1, engine dormant. Everything
                   saved here is restored on exit. */
                R._saved = {
                    myPlayer: N.myPlayer,
                    c1: st.controllers ? st.controllers[1] : null,
                    c2: st.controllers ? st.controllers[2] : null,
                    fogOfWar: st.fogOfWar,
                    audioUnlocked: st.audioUnlocked
                };
                N.myPlayer = 1;
                if (typeof CTRL !== 'undefined' && st.controllers) {
                    st.controllers[1] = CTRL.LOCAL;
                    st.controllers[2] = CTRL.AI;
                }
                st.audioUnlocked = true;
                st.selectedUnitId = null;
                st.focusedUnitId = null;
                st.actionMode = null;
                st.devAutoSim = false;

                /* Dismiss whatever screen we came from (main menu / victory). */
                if (typeof hideResultOverlay === 'function') { try { hideResultOverlay(); } catch (e) {} }
                var so = document.getElementById('startOverlay');
                if (so) {
                    so.classList.add('hidden');
                    so.style.display = 'none';
                    so.style.pointerEvents = 'none';
                    so.setAttribute('aria-hidden', 'true');
                }
                document.body.classList.add('ew-replay');
                if (R.letterbox) document.body.classList.add('ew-replay-letterbox');
                _injectReplayCss();
                _buildControls();
                _armIdleWatch();
                window.addEventListener('keydown', _onKeyDown, true);

                if (typeof transitionTo === 'function' && typeof GS !== 'undefined') {
                    try { transitionTo(GS.BATTLE); } catch (e) {}
                }

                var _nS = 0, _nR = 0;
                for (var _ci = 0; _ci < rec.events.length; _ci++) {
                    if (rec.events[_ci].k === 's') _nS++; else _nR++;
                }
                var _recDur = rec.events.length ? rec.events[rec.events.length - 1].t : 0;
                console.log('[REPLAY] Playing ' + rec.events.length + ' events (' + _nS +
                    ' snapshots, ' + _nR + ' relay) · ' + Math.round(R._durationMs / 1000) +
                    's (recorded ' + Math.round(_recDur / 1000) + 's, idle gaps compressed)');

                /* Baseline snapshot builds the world; the Three renderer
                   auto-activates off phase==='battle' just like a live match. */
                _applyBaseline();

                if (typeof syncMusicToState === 'function') {
                    try { var p = syncMusicToState(); if (p && p.catch) p.catch(function() {}); } catch (e) {}
                }

                var begin = function() {
                    if (typeof resetBoardCamera === 'function') { try { resetBoardCamera(true); } catch (e) {} }
                    R.lastTick = performance.now();
                    R.timer = setInterval(_tick, 33);
                    _toast('▶ Replay — Space pauses, Esc exits', 2600);
                };
                /* Loading screen doubles as the asset gate (GLBs, battle track,
                   sprites) so the recording opens clean — same as the guest. */
                if (typeof window.showBattleLoadingScreen === 'function') {
                    try { window.showBattleLoadingScreen(begin); } catch (e) { begin(); }
                } else begin();
            }

            /* Baseline = event 0. Playback always starts on top of a FINISHED
               match (victory screen or main menu), so the 3D renderer is still
               holding that match's animation state: death/carry tweens, a
               running time-warp, clamped death-pose model rigs and every
               "already built" serial. A real match start clears all of it via
               resetForNewMatch — the replay must too, or the first frames fight
               leftovers. Errors are caught and logged: a baseline that throws
               used to leave the finished match's board on screen with the relay
               stream (banners, spells, cameras) playing over it. */
            function _applyBaseline() {
                if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.resetForNewMatch) {
                    try { ThreeRenderer.resetForNewMatch(); } catch (e) {}
                }
                var first = R.events && R.events[0];
                if (!first || first.k !== 's') {
                    console.warn('[REPLAY] Recording has no baseline snapshot — playback will be blind');
                    return;
                }
                try {
                    _applySnapEvent(first, true);
                    R.idx = 1;
                } catch (e) {
                    console.error('[REPLAY] Baseline apply FAILED — the board is still the old match:', e);
                    R.idx = 1;
                }
                if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.invalidateUnits) {
                    try { ThreeRenderer.invalidateUnits(); } catch (e) {}
                }
                if (typeof invalidateLayoutCache === 'function') { try { invalidateLayoutCache(); } catch (e) {} }
                if (typeof renderBoard === 'function') { try { renderBoard(); } catch (e) {} }
            }

            function _tick() {
                if (!R.playing) return;
                var now = performance.now();
                var dt = now - R.lastTick;
                R.lastTick = now;
                if (!R.paused) {
                    R.playhead += dt * R.speed;
                    var n = 0;
                    while (R.idx < R.events.length && R.events[R.idx].t <= R.playhead) {
                        var ev = R.events[R.idx++];
                        try {
                            if (ev.k === 's') _applySnapEvent(ev);
                            else _applyRelayEvent(ev);
                        } catch (e) { console.warn('[REPLAY] Event apply error:', e); }
                        if (++n > 300) break; /* yield to the frame */
                    }
                    if (R.idx >= R.events.length && !R._endShown) {
                        R._endShown = true;
                        setTimeout(_showEndCard, 1200);
                    }
                }
                _updateProgressUi();
            }

            function _applyRelayEvent(ev) {
                var d = ev.d;
                if (!d || SKIP_RELAY[d.type]) return;
                if (!R.autoCam && CAMERA_RELAY[d.type]) return;
                if (typeof window._ewApplyRelay === 'function') window._ewApplyRelay(d);
            }

            function _applySnapEvent(ev, isBaseline) {
                var st = window._gameState;
                var delta = ev.d || {};
                var resolved = {}, key, v;

                if (Array.isArray(delta._del)) {
                    for (var di = 0; di < delta._del.length; di++) {
                        delete st[delta._del[di]];
                        delete R.acc[delta._del[di]];
                    }
                }

                for (key in delta) {
                    if (!delta.hasOwnProperty(key) || key === '_del') continue;
                    v = delta[key];
                    if (key === 'units' && v && v._t === 'U') {
                        var id;
                        for (id in v.c) {
                            if (v.c.hasOwnProperty(id)) R.accUnits[id] = v.c[id];
                        }
                        R.accOrder = v.o;
                        /* Deep-copy: relay-driven animations may write onto the
                           live unit objects — the accumulator must stay pristine
                           for units that go unchanged across many deltas. */
                        resolved.units = [];
                        for (var oi = 0; oi < R.accOrder.length; oi++) {
                            var uref = R.accUnits[R.accOrder[oi]];
                            if (uref) resolved.units.push(JSON.parse(JSON.stringify(uref)));
                        }
                    } else if (v && v._t === 'A') {
                        var base = Array.isArray(R.acc[key]) ? R.acc[key] : [];
                        R.acc[key] = base.concat(v.a);
                        resolved[key] = R.acc[key];
                    } else {
                        R.acc[key] = v;
                        resolved[key] = v;
                    }
                }

                /* Baseline must land on a clean slate: _ewDeserializeInto MERGES
                   plain objects key-by-key, so stale entries from this session's
                   own previous match (deployables, kill maps, zones…) would
                   survive underneath the recording. Deleting first makes every
                   baseline key a wholesale set. */
                if (isBaseline) {
                    for (key in resolved) {
                        if (resolved.hasOwnProperty(key)) { try { delete st[key]; } catch (e) {} }
                    }
                }
                if (typeof window._ewDeserializeInto === 'function') {
                    window._ewDeserializeInto(st, resolved);
                }
                _postApplySnap(st);
            }

            function _postApplySnap(st) {
                /* Keep CONFIG board dims locked to the applied board (same fix
                   as _applyRemoteState — bounds derive from CONFIG, which is
                   local and never rides a snapshot). */
                if (typeof CONFIG !== 'undefined' && st.boardTerrain && st.boardTerrain.length) {
                    var _bh2 = st.boardTerrain.length;
                    var _bw2 = (st.boardTerrain[0] && st.boardTerrain[0].length) || CONFIG.boardWidth;
                    if (_bw2 && (CONFIG.boardWidth !== _bw2 || CONFIG.boardHeight !== _bh2)) {
                        CONFIG.boardWidth = _bw2;
                        CONFIG.boardHeight = _bh2;
                        CONFIG.boardSize = Math.max(_bw2, _bh2);
                        if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                        st._terrainVersion = (st._terrainVersion || 0) + 1;
                    }
                }

                if (R.fogOff) st.fogOfWar = false;
                st._actionExecuting = false;
                st._walkAnimActive = false;
                st.devAutoSim = false;

                if (st.phase === 'battle' && !R._boardBuilt) {
                    R._boardBuilt = true;
                    if (typeof BASE_TILE !== 'undefined') CONFIG.tileSize = BASE_TILE;
                    if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                }
                if (st.phase === 'battle' && typeof window._rebuildBlitzTurnOrderFromIds === 'function') {
                    window._rebuildBlitzTurnOrderFromIds();
                }

                var appEl = document.querySelector('.app');
                if (appEl) {
                    appEl.classList.toggle('setup-mode', st.phase === 'setup');
                    appEl.classList.toggle('battle-mode', st.phase === 'battle');
                }

                /* Baseline camera choreography: follow each newly-active unit.
                   The recorded action cams / cinematics layer on top via relay. */
                if (R.autoCam && st._blitzActiveUnitId && st._blitzActiveUnitId !== R._prevActiveUnit) {
                    R._prevActiveUnit = st._blitzActiveUnitId;
                    var au = (st.units || []).find(function(u) { return u.id === st._blitzActiveUnitId && !u.dead; });
                    if (au && typeof focusBoardCameraOnTiles === 'function') {
                        /* Honour a wheel-zoom the viewer dialed in — this used
                           to force getDefaultZoom() on every unit change, so
                           replays yanked the zoom back out each activation. */
                        var _dz = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()
                            && typeof getUserZoomScale === 'function') ? getUserZoomScale()
                            : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                        if (typeof capTurnFrameZoom === 'function') _dz = capTurnFrameZoom(au, _dz);   // THE TURN FRAME (2026-11-07)
                        var _clR = typeof turnFrameTooClose === 'function' && turnFrameTooClose(au);
                        focusBoardCameraOnTiles([{ x: au.x, y: au.y }], {
                            zoom: _dz, _applyZoom: _clR, _bypassCap: _clR, holdMs: 99999, persist: true, transitionMs: 750, _fogAllowed: true
                        });
                    }
                }

                if (typeof window.render === 'function') window.render();

                if (st.winner && !R._endShown) {
                    R._endShown = true;
                    setTimeout(_showEndCard, 2400); /* let the final beat land */
                }
            }

            /* ── input guard: no game actions while a replay owns the screen ── */
            if (typeof clickTile === 'function') {
                const _ewOrigClickTile = clickTile;
                clickTile = function() {
                    if (R.playing) return;
                    return _ewOrigClickTile.apply(this, arguments);
                };
            }

            function _onKeyDown(e) {
                if (!R.playing) return;
                var k = e.key;
                var handled = true;
                if (k === ' ') _togglePause();
                else if (k === 'Escape') _exitReplay();
                else if (k === 'ArrowRight') _cycleSpeed(1);
                else if (k === 'ArrowLeft') _cycleSpeed(-1);
                else if (k === 'c' || k === 'C') _toggleAutoCam();
                else if (k === 'f' || k === 'F') _toggleFog();
                else if (k === 'l' || k === 'L') _toggleLetterbox();
                else handled = false;
                if (handled) e.preventDefault();
                /* swallow game hotkeys either way — the engine must not react */
                e.stopImmediatePropagation();
                e.stopPropagation();
            }

            /* ── controls / chrome ── */

            function _injectReplayCss() {
                if (document.getElementById('ewReplayCss')) return;
                var css = [
                    /* vic-podium-style HUD park: keep only the 3D canvas and the
                       CSS2D overlay (nameplates + floating damage text). */
                    'body.ew-replay #mapRow > *:not(.map-center) { visibility: hidden !important; }',
                    'body.ew-replay .map-center > *:not(#threeCanvas):not(#css2dOverlay) { visibility: hidden !important; }',
                    'body.ew-replay #sidebarPanel, body.ew-replay #scorePanel,',
                    'body.ew-replay .battle-top-scoreboard, body.ew-replay #battleMinimap { visibility: hidden !important; }',
                    'body.ew-replay.ew-replay-idle { cursor: none; }',
                    'body.ew-replay.ew-replay-idle #ewReplayControls { opacity: 0; }',
                    '.ew-replay-bar { position: fixed; left: 0; right: 0; height: 8vh; background: #000;',
                    '  z-index: 6000; pointer-events: none; transition: transform 0.6s ease; }',
                    '.ew-replay-bar.top { top: 0; transform: translateY(-101%); }',
                    '.ew-replay-bar.bottom { bottom: 0; transform: translateY(101%); }',
                    'body.ew-replay-letterbox .ew-replay-bar { transform: translateY(0); }',
                    '#ewReplayControls { position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%);',
                    '  z-index: 6002; display: flex; gap: 6px; align-items: center; padding: 7px 10px;',
                    '  background: rgba(8,10,18,0.88); border: 1px solid rgba(120,140,180,0.25);',
                    '  border-radius: 8px; transition: opacity 0.45s ease; font-family: "DotGothic16", monospace; }',
                    '#ewReplayControls button { background: rgba(30,36,54,0.9); color: #cfd6e6;',
                    '  border: 1px solid rgba(120,140,180,0.3); border-radius: 5px; padding: 4px 10px;',
                    '  font-family: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }',
                    '#ewReplayControls button:hover { background: rgba(60,70,100,0.9); color: #fff; }',
                    '#ewReplayControls .ewr-time { color: #8a93a8; font-size: 11px; min-width: 86px; text-align: center; }',
                    '#ewReplayControls .ewr-prog { width: 120px; height: 4px; background: rgba(120,140,180,0.25);',
                    '  border-radius: 2px; overflow: hidden; }',
                    '#ewReplayControls .ewr-prog > div { height: 100%; width: 0%; background: #55d38a; }',
                    '#ewReplayEnd { position: fixed; inset: 0; z-index: 6005; display: flex; flex-direction: column;',
                    '  align-items: center; justify-content: center; gap: 14px; background: rgba(4,6,12,0.72); }',
                    '#ewReplayEnd .ewr-title { font-family: "DotGothic16", monospace; font-size: 30px; color: #fff;',
                    '  letter-spacing: 0.22em; text-transform: uppercase; text-shadow: 0 0 18px rgba(85,211,138,0.5); }',
                    '#ewReplayEnd .ewr-sub { font-family: "DotGothic16", monospace; font-size: 14px; color: #8a93a8; }',
                    '#ewReplayEnd .ewr-row { display: flex; gap: 10px; margin-top: 8px; }',
                    '#ewReplayEnd button { background: rgba(30,36,54,0.95); color: #cfd6e6; font-size: 14px;',
                    '  border: 1px solid rgba(120,140,180,0.4); border-radius: 6px; padding: 10px 22px;',
                    '  font-family: "DotGothic16", monospace; cursor: pointer; }',
                    '#ewReplayEnd button:hover { background: rgba(60,70,100,0.95); color: #fff; }',
                    '#ewReplayToast { position: fixed; top: 9vh; left: 50%; transform: translateX(-50%);',
                    '  z-index: 6010; background: rgba(8,10,18,0.92); color: #cfd6e6; padding: 9px 18px;',
                    '  border: 1px solid rgba(120,140,180,0.3); border-radius: 6px;',
                    '  font-family: "DotGothic16", monospace; font-size: 13px; pointer-events: none;',
                    '  opacity: 0; transition: opacity 0.35s ease; }'
                ].join('\n');
                var el = document.createElement('style');
                el.id = 'ewReplayCss';
                el.textContent = css;
                document.head.appendChild(el);
            }

            function _buildControls() {
                _removeControls();
                var top = document.createElement('div');
                top.className = 'ew-replay-bar top';
                top.id = 'ewReplayBarTop';
                var bot = document.createElement('div');
                bot.className = 'ew-replay-bar bottom';
                bot.id = 'ewReplayBarBottom';
                document.body.appendChild(top);
                document.body.appendChild(bot);

                var c = document.createElement('div');
                c.id = 'ewReplayControls';
                c.innerHTML =
                    '<button id="ewrPause" title="Space">⏸</button>' +
                    '<button id="ewrSpeed" title="←/→">1×</button>' +
                    '<button id="ewrRestart" title="Restart">↻</button>' +
                    '<div class="ewr-prog"><div id="ewrProgFill"></div></div>' +
                    '<span class="ewr-time" id="ewrTime">0:00 / 0:00</span>' +
                    '<button id="ewrCam" title="C — auto camera vs free camera">📷 AUTO</button>' +
                    '<button id="ewrFog" title="F — fog of war">FOG OFF</button>' +
                    '<button id="ewrBox" title="L — letterbox bars">⬛</button>' +
                    '<button id="ewrExit" title="Esc">✕ EXIT</button>';
                document.body.appendChild(c);
                document.getElementById('ewrPause').onclick = _togglePause;
                document.getElementById('ewrSpeed').onclick = function() { _cycleSpeed(1); };
                document.getElementById('ewrRestart').onclick = _restartReplay;
                document.getElementById('ewrCam').onclick = _toggleAutoCam;
                document.getElementById('ewrFog').onclick = _toggleFog;
                document.getElementById('ewrBox').onclick = _toggleLetterbox;
                document.getElementById('ewrExit').onclick = _exitReplay;
            }

            function _removeControls() {
                ['ewReplayControls', 'ewReplayBarTop', 'ewReplayBarBottom', 'ewReplayEnd'].forEach(function(id) {
                    var el = document.getElementById(id);
                    if (el) el.remove();
                });
            }

            function _armIdleWatch() {
                var reset = function() {
                    document.body.classList.remove('ew-replay-idle');
                    if (R._idleTimer) clearTimeout(R._idleTimer);
                    R._idleTimer = setTimeout(function() {
                        if (R.playing && !R.paused) document.body.classList.add('ew-replay-idle');
                    }, 2600);
                };
                R._idleReset = reset;
                window.addEventListener('mousemove', reset);
                window.addEventListener('pointerdown', reset);
                reset();
            }

            function _disarmIdleWatch() {
                if (R._idleTimer) { clearTimeout(R._idleTimer); R._idleTimer = null; }
                if (R._idleReset) {
                    window.removeEventListener('mousemove', R._idleReset);
                    window.removeEventListener('pointerdown', R._idleReset);
                    R._idleReset = null;
                }
                document.body.classList.remove('ew-replay-idle');
            }

            function _fmtTime(ms) {
                var s = Math.max(0, Math.floor(ms / 1000));
                return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
            }

            function _updateProgressUi() {
                var fill = document.getElementById('ewrProgFill');
                var time = document.getElementById('ewrTime');
                if (fill && R._durationMs > 0) {
                    fill.style.width = Math.min(100, (R.playhead / R._durationMs) * 100) + '%';
                }
                if (time) time.textContent = _fmtTime(Math.min(R.playhead, R._durationMs)) + ' / ' + _fmtTime(R._durationMs);
            }

            function _togglePause() {
                R.paused = !R.paused;
                var b = document.getElementById('ewrPause');
                if (b) b.textContent = R.paused ? '▶' : '⏸';
                if (R.paused) document.body.classList.remove('ew-replay-idle');
            }

            function _cycleSpeed(dir) {
                var i = SPEEDS.indexOf(R.speed);
                i = (i + dir + SPEEDS.length) % SPEEDS.length;
                R.speed = SPEEDS[i];
                var b = document.getElementById('ewrSpeed');
                if (b) b.textContent = R.speed + '×';
            }

            function _toggleAutoCam() {
                R.autoCam = !R.autoCam;
                var b = document.getElementById('ewrCam');
                if (b) b.textContent = R.autoCam ? '📷 AUTO' : '📷 FREE';
                _toast(R.autoCam ? 'Auto camera' : 'Free camera — drag / zoom to film your own shots', 2200);
            }

            function _toggleFog() {
                R.fogOff = !R.fogOff;
                var st = window._gameState;
                if (st) {
                    if (R.fogOff) st.fogOfWar = false;
                    else if (R.acc && R.acc.fogOfWar !== undefined) st.fogOfWar = R.acc.fogOfWar;
                    if (typeof window.render === 'function') window.render();
                }
                var b = document.getElementById('ewrFog');
                if (b) b.textContent = R.fogOff ? 'FOG OFF' : 'FOG ON';
            }

            function _toggleLetterbox() {
                R.letterbox = !R.letterbox;
                document.body.classList.toggle('ew-replay-letterbox', R.letterbox);
            }

            function _showEndCard() {
                if (!R.playing) return;
                R.paused = true;
                var old = document.getElementById('ewReplayEnd');
                if (old) old.remove();
                var st = window._gameState;
                var winner = (st && st.winner) || (R.meta && R.meta.winner);
                var names = (R.meta && R.meta.names) || {};
                var winName = winner ? (names[winner] || ('Player ' + winner)) : null;
                var div = document.createElement('div');
                div.id = 'ewReplayEnd';
                div.innerHTML =
                    '<div class="ewr-title">Replay Complete</div>' +
                    (winName ? '<div class="ewr-sub">Winner: ' + String(winName).replace(/[<>&]/g, '') + '</div>' : '') +
                    '<div class="ewr-sub">' + _fmtTime(R._durationMs) + ' · ' + ((R.meta && R.meta.rounds) ? ('Round ' + R.meta.rounds) : '') + '</div>' +
                    '<div class="ewr-row"><button id="ewrAgain">↻ Watch Again</button>' +
                    '<button id="ewrEndExit">✕ Exit Replay</button></div>';
                document.body.appendChild(div);
                document.getElementById('ewrAgain').onclick = _restartReplay;
                document.getElementById('ewrEndExit').onclick = _exitReplay;
                document.body.classList.remove('ew-replay-idle');
            }

            function _restartReplay() {
                if (!R.playing || !R.events) return;
                var end = document.getElementById('ewReplayEnd');
                if (end) end.remove();
                R.idx = 0;
                R.playhead = 0;
                R.acc = {};
                R.accUnits = {};
                R.accOrder = [];
                R._prevActiveUnit = null;
                R._endShown = false;
                R.paused = false;
                var b = document.getElementById('ewrPause');
                if (b) b.textContent = '⏸';
                _applyBaseline();
                if (typeof resetBoardCamera === 'function') { try { resetBoardCamera(true); } catch (e) {} }
                R.lastTick = performance.now();
            }

            function _exitReplay() {
                if (!R.playing) return;
                R.playing = false;
                R.paused = false;
                if (R.timer) { clearInterval(R.timer); R.timer = null; }
                window.removeEventListener('keydown', _onKeyDown, true);
                _disarmIdleWatch();
                _removeControls();
                document.body.classList.remove('ew-replay');
                document.body.classList.remove('ew-replay-letterbox');

                var st = window._gameState;
                var N = window._NET;
                if (R._saved) {
                    if (N) N.myPlayer = R._saved.myPlayer;
                    if (st && st.controllers) {
                        if (R._saved.c1 != null) st.controllers[1] = R._saved.c1;
                        if (R._saved.c2 != null) st.controllers[2] = R._saved.c2;
                    }
                    if (st) {
                        st.fogOfWar = R._saved.fogOfWar;
                        st.audioUnlocked = R._saved.audioUnlocked || st.audioUnlocked;
                    }
                    R._saved = null;
                }
                R.events = null;
                R.acc = null;
                R.accUnits = null;
                R.accOrder = null;

                if (typeof window.backToMainMenu === 'function') {
                    try { window.backToMainMenu(); } catch (e) { window.location.reload(); }
                } else {
                    window.location.reload();
                }
            }
            window._ewReplayExit = _exitReplay;

            /* ── entry-point chrome ── */

            var _toastTimer = null;
            function _toast(msg, ms) {
                var el = document.getElementById('ewReplayToast');
                if (!el) {
                    _injectReplayCss();
                    el = document.createElement('div');
                    el.id = 'ewReplayToast';
                    document.body.appendChild(el);
                }
                el.textContent = msg;
                /* force a style flush so back-to-back toasts re-fade */
                void el.offsetWidth;
                el.style.opacity = '1';
                if (_toastTimer) clearTimeout(_toastTimer);
                _toastTimer = setTimeout(function() { el.style.opacity = '0'; }, ms || 3200);
            }

            /* "🎬 Watch Replay" on the victory screen — injected (not in the
               static HTML) because _restoreResultOverlayButtons rewrites
               #vicBottom wholesale, and because it should only appear when a
               recording of this match actually exists. */
            function _injectVictoryReplayBtn() {
                var tries = 0;
                var iv = setInterval(function() {
                    tries++;
                    var overlay = document.getElementById('resultOverlay');
                    var bottom = document.getElementById('vicBottom');
                    if (overlay && bottom && !overlay.classList.contains('hidden')) {
                        if (!document.getElementById('ewReplayVicBtn')) {
                            var ref = document.getElementById('exportLastMatchBtn') || bottom.firstChild;
                            var b = document.createElement('button');
                            b.id = 'ewReplayVicBtn';
                            b.textContent = '🎬 Watch Replay';
                            if (ref && ref.className) b.className = ref.className;
                            b.onclick = function() { window._ewReplayLastMatch(); };
                            bottom.insertBefore(b, ref || null);
                        }
                        clearInterval(iv);
                    } else if (tries > 60) {
                        clearInterval(iv);
                    }
                }, 250);
            }

            /* console/debug hooks (also used by the offline codec self-test) */
            window._ewReplayInternals = {
                recStart: _recStart,
                captureSnap: _recCaptureSnap,
                applySnap: _applySnapEvent,
                loadSaved: _loadSavedReplay
            };
        })();


