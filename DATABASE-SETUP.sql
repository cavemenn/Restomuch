CREATE TABLE dishes (
  id serial primary key,
  name text not null,
  price numeric(10, 2) not null,
  category text not null,
  description text not null
);

INSERT INTO dishes (name, price, category, description)
VALUES
  ('Lemongrass chicken', 18.00, 'From the grill', 'Charred chicken thigh, turmeric rice, cucumber and a sharp lime dressing.'),
  ('Sambal butter pasta', 16.00, 'House favourite', 'A proper tangle of spaghetti, sambal butter, roasted tomatoes and herbs.'),
  ('Corn rib snack', 10.00, 'Small plate', 'Sweet corn, smoky spice, cotija-style cheese and a squeeze of lime.'),
  ('Coconut sago', 8.00, 'Something sweet', 'Cold coconut milk, pandan sago pearls and a spoonful of palm sugar.');
