import {A,S} from "../state.js";
import {$,guard,toast} from "../util.js";
import {open_} from "../ui/render.js";
import {connect} from "../services/bridge.js";
/* Admin: connect to the scholar site with the staff password (only needed once per browser). */
Object.assign(A,{
 bridgeModal:()=>open_(`<div class="row sp"><h2 style="margin:0">Connect to the scholar site</h2><button class="text" onclick="A.close()">Cancel</button></div>
  <p class="mut" style="margin:6px 0 0">Enter the staff password for ${S.user?S.user.email:'this account'}. It is only used to sign in once and is not saved.</p>
  <label for="brPw">Password</label><input id="brPw" type="password" autocomplete="current-password"><button style="width:100%;margin-top:14px;min-height:56px" onclick="A.bridgeConnectPw()">Connect</button>`),
 bridgeConnectPw:guard(async pw=>{const p=pw||($('#brPw')||{}).value;if(!p)return toast('Enter the password');A.close();await connect(p)})
});
