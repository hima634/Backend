import express from 'express';
import { isAuthenticated } from '../middleware/isAuthenticated.js';
import { addItem, deleteItem, editItem, filterItems, getAllItems, getItemById, getItemNearBy, getMyListings, getOwnerListings, searchItemSuggestions } from '../Controller/ItemController.js';

const ItemRoute=express.Router();

ItemRoute.post('/add-item',isAuthenticated,addItem)
ItemRoute.get('/getAll',getAllItems);
ItemRoute.get('/nearby',getItemNearBy);
ItemRoute.get("/suggest", searchItemSuggestions);
ItemRoute.get("/filter", filterItems);

ItemRoute.get('/getItemById/:id',getItemById); 

ItemRoute.delete('/delete-item/:id',isAuthenticated,deleteItem); 

ItemRoute.get('/owner/:id',getOwnerListings); 

ItemRoute.get('/my-list/',isAuthenticated,getMyListings); 


ItemRoute.put('/edit-item/:id',isAuthenticated,editItem); 

export default ItemRoute;