const loader = document.querySelector('.loader');
setTimeout(() =>{
    try{
        document.querySelector('body').classList.remove('sb-hidden');
        loader.classList.remove('show');

        if(info.edit === 1){
            btnSearchFlight.click();
        }
        console.log("Index ON")
        fetch(`${API_URL}/view`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer 123123123',
            },
            body: JSON.stringify({message: 'P2'})
        })
    }catch(err){
        console.log(err);
    }
}, 2500);

