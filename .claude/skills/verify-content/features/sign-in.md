# Sign-in card

Every page shows a "Sign in to continue" card until the learner enters an access code the backend accepts. A wrong code keeps the card up with a message, and a good code reloads the page with the learner's name in the top bar and a "log out" link.

## Sub-features

- `signin-card` shows the card, labelled "Access code", with the page behind it unreachable.
- `signin-wrong` keeps the card and says the code wasn't recognized.
- `signin-ok` reloads signed in, with the name badge in the top bar.
- `signin-stored` saves the identity so the next page opens signed in.
- `signin-logout` clears the identity and shows the card again.

## How to get to it (user POV)

- Open any page signed out, such as `index.html` or `weeks/w01/d1.html`.
- Choose "log out" in the top bar after signing in.

## Driving it with control.mjs

Preconditions:

- `doctor` passes. The browser starts signed out.

- **Card.** Open the hub. `drive --path index.html --step 'expect role=dialog name="Sign in to continue"' --step 'expect label="Access code"' --step 'aria name=card'`. The ARIA snapshot shows the dialog, the textbox and the "Sign in" button.
- **Wrong code.** `drive --path index.html --step 'fill label="Access code" value="WRONG-CODE"' --step 'click role=button name="Sign in"' --step 'expect text="wasn’t recognized"' --step 'shot name=wrong'`. `run.json` lists `POST /auth/login` and the card stays.
- **Good code.** `drive --path index.html --sign-in --step 'storage key=fde_identity' --step 'shot name=signed-in'`. The badge reads "Synthetic Learner" and `fde_identity` holds `"role":"learner"`.
- **Next page stays signed in.** Add `--step 'goto path="weeks/w01/d1.html"' --step 'expect-not role=dialog name="Sign in to continue"'` to the good-code drive.
- **Log out.** Add `--step 'click role=link name="log out"' --step 'expect role=dialog name="Sign in to continue"'`.

## Gotchas

- The wrong-code message uses a curly apostrophe (wasn’t). Match the part after it, or copy the character.
- A failed backend call shows "Sign-in is temporarily unavailable" instead. If you see it, the Worker stub did not answer: check `network.worker` in `run.json`.
- The card can switch to an email sign-in form after it loads. The access-code field stays; don't drive the email form, which sends real mail in production.
