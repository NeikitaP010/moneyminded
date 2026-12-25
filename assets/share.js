(function(){
  document.querySelectorAll('[data-share]').forEach(function(row){
    var c=document.querySelector('link[rel="canonical"]'),m=document.querySelector('meta[property="og:url"]');
    var url=(c&&c.href)||(m&&m.content)||location.href;
    var li=row.querySelector('.share-li');
    if(li)li.href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(url);
    var btn=row.querySelector('.share-copy'),done=row.querySelector('.share-copied');
    if(btn)btn.addEventListener('click',function(){
      var ok=function(){if(done){done.hidden=false;setTimeout(function(){done.hidden=true;},2000);}};
      var fb=function(){var t=document.createElement('textarea');t.value=url;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}document.body.removeChild(t);};
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(ok).catch(fb);}else{fb();}
    });
  });
})();
