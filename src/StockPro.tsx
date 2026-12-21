.sp-name{display:inline-flex!important;align-items:center;gap:9px;min-width:0;vertical-align:middle;color:inherit!important;font:inherit!important;white-space:normal!important;overflow-wrap:anywhere}
.sp-name>span{font:inherit!important;color:inherit!important;white-space:normal!important}
.sp-name i{background:#fff;border:1px solid #dce6f0;color:#315471;display:inline-grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border-radius:8px}
.sp-name img{width:28px;height:28px;object-fit:contain}
.sp-fields{grid-column:1/-1;display:grid;gap:9px;min-width:0}
.sp-line,.sp-picked,.sp-search{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:white}
.sp-line button,.sp-picked small{color:#7be9ff;display:flex;gap:6px;align-items:center}
.sp-picked,.sp-options button,.sp-search{background:#092442;border:1px solid #396185;border-radius:10px;padding:6px 10px;color:white;text-align:left}
.sp-picked,.sp-options button{font-weight:650;font-size:14px}
.sp-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-height:156px;overflow:auto;overscroll-behavior:contain}
.sp-options button{min-height:46px;overflow-wrap:anywhere}
.sp-fields button:hover,.sp-fields button:focus-visible,.sp-search:focus-within{border-color:#54d6ff;background:#144a77}
.sp-search input{background:transparent;color:white;outline:0;flex:1;min-width:0;font-size:16px;height:30px}
.sp-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sp-pair .field,.sp-pair input{min-width:0;width:100%}
@media(max-width:600px){.sp-options{grid-template-columns:repeat(2,minmax(0,1fr))}.sp-options button{padding:5px;font-size:13px}.sp-name{gap:6px}.sp-pair{gap:7px}.sp-fields .field input{padding:7px;font-size:16px}.modal .form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.modal .field,.modal .field input,.modal .field select{min-width:0;max-width:100%}}
.sp-fields .sp-my{grid-template-columns:minmax(0,1.65fr) minmax(80px,1fr)}
.sp-fields .sp-list{flex-wrap:wrap;max-height:112px;overflow:auto;overscroll-behavior:contain;gap:6px;padding-right:3px}
.sp-fields .sp-list button{font-size:13px;white-space:normal;overflow-wrap:anywhere;padding:8px 10px;min-height:35px;text-align:left}
.sp-tech{background:#0c2a49;border-radius:10px;padding:10px 12px}.sp-tech summary{cursor:pointer;color:#fff;font-weight:600;font-size:14px}
.sp-tech .sp-pair{margin-top:12px;gap:10px}.sp-fields .sp-info{color:#9de6fc;font-size:13px;line-height:1.4}
.sp-tech input{font-size:14px;padding:8px}.sp-fields>.field{min-width:0}.sp-fields input{min-width:0;width:100%}.tech dl{display:grid;grid-template-columns:1fr 1fr;gap:12px}.tech dt{color:#adcae7;font-size:12px}.tech dd{margin:0;overflow-wrap:anywhere}.tech p{font-size:13px;color:#85dafa}.sp-name i{background:#1c4469;border-color:#3e6790;color:#b7defa}
@media(max-width:600px){.sp-tech{padding:9px}.sp-tech .field input{font-size:16px}.sp-fields .sp-list button{min-height:38px}.sp-fields .sp-list{max-height:94px}}
